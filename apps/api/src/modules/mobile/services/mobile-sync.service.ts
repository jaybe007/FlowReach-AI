import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { SyncDraftBatchDto, MobileDraftItemDto } from '../dto/mobile.dto';
import { SyncStatus } from '@flowreach/shared';

@Injectable()
export class MobileSyncService {
  private readonly logger = new Logger(MobileSyncService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Process an incoming batch of offline drafts from a mobile client
   */
  async processBatch(
    userId: string,
    organisationId: string,
    dto: SyncDraftBatchDto,
  ) {
    this.logger.log(
      `Processing offline sync batch of ${dto.drafts.length} drafts from device ${dto.deviceId}`,
    );

    // Resolve or find device
    const device = await this.prisma.mobileDevice.findFirst({
      where: {
        OR: [{ id: dto.deviceId }, { deviceId: dto.deviceId }],
      },
    });

    const deviceDbId = device ? device.id : dto.deviceId;

    // Create sync job record
    const syncJob = await this.prisma.mobileSyncJob.create({
      data: {
        deviceId: deviceDbId,
        userId,
        organisationId,
        syncType: 'draft_upload',
        recordsCount: dto.drafts.length,
        status: 'started',
      },
    });

    const results: {
      clientDraftId: string;
      serverEntityId?: string;
      syncStatus: SyncStatus;
      conflictReason?: string;
    }[] = [];

    let syncedCount = 0;
    let conflictCount = 0;
    let failedCount = 0;

    for (const draft of dto.drafts) {
      try {
        const result = await this.processIndividualDraft(userId, organisationId, draft);
        results.push(result);

        if (result.syncStatus === 'synced') syncedCount++;
        else if (result.syncStatus === 'conflict') conflictCount++;
        else failedCount++;
      } catch (err: any) {
        this.logger.error(`Error syncing draft ${draft.clientDraftId}: ${err.message}`);
        failedCount++;
        results.push({
          clientDraftId: draft.clientDraftId,
          syncStatus: 'failed',
          conflictReason: err.message,
        });
      }
    }

    // Complete sync job
    await this.prisma.mobileSyncJob.update({
      where: { id: syncJob.id },
      data: {
        status: failedCount > 0 && syncedCount === 0 ? 'failed' : 'completed',
        completedAt: new Date(),
        errorDetails: failedCount > 0 ? `${failedCount} drafts failed during sync` : null,
      },
    });

    return {
      jobId: syncJob.id,
      syncedCount,
      conflictCount,
      failedCount,
      results,
    };
  }

  /**
   * Process single offline draft with conflict detection
   */
  private async processIndividualDraft(
    userId: string,
    organisationId: string,
    draft: MobileDraftItemDto,
  ) {
    const clientCreatedAt = new Date(draft.clientCreatedAt);

    // Check if draft already exists in DB
    const existingDraft = await this.prisma.mobileOfflineDraft.findUnique({
      where: { clientDraftId: draft.clientDraftId },
    });

    if (existingDraft && existingDraft.syncStatus === 'synced') {
      return {
        clientDraftId: draft.clientDraftId,
        syncStatus: 'synced' as SyncStatus,
      };
    }

    let syncStatus: SyncStatus = 'synced';
    let conflictReason: string | undefined = undefined;
    let serverEntityId: string | undefined = undefined;

    // Handle lead entity type
    if (draft.entityType === 'lead') {
      if (draft.action === 'create') {
        // Resolve default pipeline and first stage for the organisation
        let pipeline = await this.prisma.salesPipeline.findFirst({
          where: { organisationId },
          include: { stages: { orderBy: { orderIndex: 'asc' }, take: 1 } },
        });

        if (!pipeline) {
          pipeline = await this.prisma.salesPipeline.create({
            data: {
              organisationId,
              name: 'Standard B2B Sales Pipeline',
              code: 'standard_b2b',
              isDefault: true,
              stages: {
                create: [
                  {
                    name: 'New Lead',
                    code: 'new_lead',
                    orderIndex: 0,
                    winProbability: 10,
                    color: '#3b82f6',
                  },
                ],
              },
            },
            include: { stages: { orderBy: { orderIndex: 'asc' } } },
          });
        }

        const stageId = (pipeline && pipeline.stages[0]?.id) || 'default-stage';
        const pipelineId = pipeline ? pipeline.id : 'default-pipeline';

        const lead = await this.prisma.lead.create({
          data: {
            organisationId,
            pipelineId,
            stageId,
            createdById: userId,
            title: draft.draftPayload.title || draft.draftPayload.businessName || 'Mobile Lead',
            businessName: draft.draftPayload.businessName || draft.draftPayload.fullName || 'New Enterprise Lead',
            contactName: draft.draftPayload.contactName || draft.draftPayload.fullName,
            businessEmail: draft.draftPayload.email || draft.draftPayload.businessEmail,
            businessPhone: draft.draftPayload.phone || draft.draftPayload.businessPhone,
            status: draft.draftPayload.status || 'open',
            source: 'mobile_offline',
            leadScore: Number(draft.draftPayload.score) || 50,
          },
        });
        serverEntityId = lead.id;
      } else if (draft.action === 'update' && draft.draftPayload.id) {
        // Check conflict on existing lead
        const existingLead = await this.prisma.lead.findUnique({
          where: { id: draft.draftPayload.id },
        });

        if (!existingLead) {
          syncStatus = 'failed';
          conflictReason = 'Target lead record does not exist on server';
        } else if (existingLead.updatedAt > clientCreatedAt) {
          syncStatus = 'conflict';
          conflictReason = `Lead was updated on server at ${existingLead.updatedAt.toISOString()} after client created draft at ${clientCreatedAt.toISOString()}`;
        } else {
          const updatedLead = await this.prisma.lead.update({
            where: { id: draft.draftPayload.id },
            data: {
              businessName: draft.draftPayload.businessName ?? undefined,
              contactName: draft.draftPayload.contactName ?? undefined,
              status: draft.draftPayload.status ?? undefined,
              leadScore: draft.draftPayload.score ? Number(draft.draftPayload.score) : undefined,
            },
          });
          serverEntityId = updatedLead.id;
        }
      }
    } else {
      // Generic entity type handling (deal_note, task, approval_response, communication)
      serverEntityId = draft.draftPayload.id || draft.clientDraftId;
    }

    // Upsert the offline draft record in DB for tracking
    await this.prisma.mobileOfflineDraft.upsert({
      where: { clientDraftId: draft.clientDraftId },
      create: {
        userId,
        organisationId,
        clientDraftId: draft.clientDraftId,
        entityType: draft.entityType,
        action: draft.action,
        draftPayload: draft.draftPayload,
        syncStatus,
        conflictReason,
        clientCreatedAt,
        syncedAt: syncStatus === 'synced' ? new Date() : null,
      },
      update: {
        syncStatus,
        conflictReason,
        syncedAt: syncStatus === 'synced' ? new Date() : null,
      },
    });

    return {
      clientDraftId: draft.clientDraftId,
      serverEntityId,
      syncStatus,
      conflictReason,
    };
  }

  /**
   * List pending or conflicted drafts
   */
  async listDrafts(userId: string, organisationId: string, status?: SyncStatus) {
    return this.prisma.mobileOfflineDraft.findMany({
      where: {
        userId,
        organisationId,
        syncStatus: status ?? undefined,
      },
      orderBy: { clientCreatedAt: 'desc' },
    });
  }

  /**
   * Resolve a draft conflict using chosen strategy
   */
  async resolveConflict(
    userId: string,
    draftId: string,
    strategy: 'server_wins' | 'client_wins',
  ) {
    const draft = await this.prisma.mobileOfflineDraft.findFirst({
      where: {
        OR: [{ id: draftId }, { clientDraftId: draftId }],
        userId,
      },
    });

    if (!draft) {
      throw new NotFoundException(`Draft ${draftId} not found`);
    }

    if (strategy === 'server_wins') {
      // Discard client draft
      return this.prisma.mobileOfflineDraft.update({
        where: { id: draft.id },
        data: {
          syncStatus: 'synced',
          conflictReason: 'Resolved by accepting server version',
          syncedAt: new Date(),
        },
      });
    } else {
      // Client wins: force apply client payload
      const payload: any = draft.draftPayload;
      if (draft.entityType === 'lead' && payload.id) {
        await this.prisma.lead.update({
          where: { id: payload.id },
          data: {
            businessName: payload.businessName ?? undefined,
            contactName: payload.contactName ?? undefined,
            status: payload.status ?? undefined,
            leadScore: payload.score ? Number(payload.score) : undefined,
          },
        });
      }

      return this.prisma.mobileOfflineDraft.update({
        where: { id: draft.id },
        data: {
          syncStatus: 'synced',
          conflictReason: 'Resolved by forcing client version',
          syncedAt: new Date(),
        },
      });
    }
  }
}

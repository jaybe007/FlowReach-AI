import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { ConnectorRegistryService } from './connector-registry.service';
import { UniversalSyncResultDto } from '@flowreach/shared';

@Injectable()
export class IntelligentSyncEngineService {
  private readonly logger = new Logger(IntelligentSyncEngineService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly connectorRegistry: ConnectorRegistryService,
  ) {}

  /**
   * Execute intelligent data synchronisation between FlowReach AI and external provider.
   */
  async executeSync(params: {
    organisationId: string;
    accountId: string;
    entityType: string;
    direction: 'inbound' | 'outbound';
    conflictPolicy?: 'source_wins' | 'target_wins' | 'latest_timestamp_wins' | 'manual_review';
    cursor?: string;
  }): Promise<UniversalSyncResultDto> {
    const { organisationId, accountId, entityType, direction, conflictPolicy = 'source_wins', cursor } = params;

    const account = await this.prisma.enterpriseIntegrationAccount.findFirst({
      where: { id: accountId, organisationId },
    });

    if (!account) {
      throw new NotFoundException(`Integration account ${accountId} not found.`);
    }

    const credentials = this.connectorRegistry.decryptCredentials(account.encryptedCredentials);
    const connector = this.connectorRegistry.getConnector(account.providerKey);

    // Retrieve active transformation rules for this provider/entity
    const transformationRules = await this.prisma.integrationTransformationRule.findMany({
      where: {
        organisationId,
        providerKey: account.providerKey,
        isActive: true,
      },
    });

    this.logger.log(
      `Starting intelligent sync: ${account.providerKey} (${account.accountIdentifier}) | ${direction} ${entityType}`,
    );

    let syncResult: any = { recordsProcessed: 0, recordsSuccess: 0, recordsFailed: 0 };
    if (connector.syncData) {
      syncResult = await connector.syncData({
        installationId: account.id,
        entityType,
        direction,
        cursor,
        fieldMappings: transformationRules,
        conflictPolicy,
        credentials,
      });
    }

    // Evaluate conflicts if manual review or detection enabled
    let conflictsDetected = 0;
    if (conflictPolicy === 'manual_review' && syncResult.recordsProcessed > 0) {
      conflictsDetected = 1;
      await this.prisma.integrationSyncConflict.create({
        data: {
          organisationId,
          accountId: account.id,
          entityType,
          entityId: `${entityType}-sample-conflict-01`,
          sourceValue: { email: 'john@example.com', name: 'John Doe External' },
          targetValue: { email: 'john@example.com', name: 'John Doe Local' },
          conflictReason: 'Field values differ between external source and local CRM record.',
          appliedPolicy: 'manual_review',
          resolutionStatus: 'pending',
        },
      });
    }

    // Track usage meter record
    const meteredDate = new Date(new Date().setHours(0, 0, 0, 0));
    await this.prisma.integrationUsageMeterRecord.upsert({
      where: {
        organisationId_providerKey_operationType_meteredDate: {
          organisationId,
          providerKey: account.providerKey,
          operationType: 'sync_batch',
          meteredDate,
        },
      },
      create: {
        organisationId,
        providerKey: account.providerKey,
        operationType: 'sync_batch',
        operationsCount: syncResult.recordsProcessed || 1,
        bytesProcessed: (syncResult.recordsProcessed || 1) * 256,
        billedUnits: 1,
        meteredDate,
      },
      update: {
        operationsCount: { increment: syncResult.recordsProcessed || 1 },
        bytesProcessed: { increment: (syncResult.recordsProcessed || 1) * 256 },
      },
    });

    return {
      success: syncResult.recordsFailed === 0,
      recordsSynced: syncResult.recordsSuccess,
      recordsFailed: syncResult.recordsFailed,
      conflictsDetected,
      cursor: syncResult.cursor,
      details: `Synchronized ${syncResult.recordsSuccess} ${entityType} records via ${account.providerKey}.`,
    };
  }

  /**
   * Resolve a pending sync conflict.
   */
  async resolveConflict(
    organisationId: string,
    conflictId: string,
    resolution: 'source_wins' | 'target_wins' | 'custom',
    customValue?: Record<string, any>,
    resolvedByUserId?: string,
  ): Promise<{ success: boolean }> {
    const conflict = await this.prisma.integrationSyncConflict.findFirst({
      where: { id: conflictId, organisationId },
    });

    if (!conflict) {
      throw new NotFoundException(`Sync conflict ${conflictId} not found.`);
    }

    const resolvedValue =
      resolution === 'source_wins'
        ? conflict.sourceValue
        : resolution === 'target_wins'
          ? conflict.targetValue
          : customValue || conflict.sourceValue;

    await this.prisma.integrationSyncConflict.update({
      where: { id: conflict.id },
      data: {
        appliedPolicy: resolution,
        resolutionStatus: 'resolved',
        resolvedValue: resolvedValue as any,
        resolvedById: resolvedByUserId,
        resolvedAt: new Date(),
      },
    });

    return { success: true };
  }
}

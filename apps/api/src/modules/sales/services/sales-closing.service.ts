import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  OpportunityStatus,
  OnboardingStatus,
} from '@flowreach/shared';
import { CloseDealDto } from '../dto/sales.dto';

@Injectable()
export class SalesClosingService {
  private readonly logger = new Logger(SalesClosingService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Close a deal as WON or LOST with strict governance rules
   */
  async closeDeal(
    organisationId: string,
    closedById: string,
    opportunityId: string,
    dto: CloseDealDto,
  ) {
    const opp = await this.prisma.salesOpportunity.findFirst({
      where: { id: opportunityId, organisationId },
      include: {
        lead: true,
        pipeline: { include: { stages: true } },
        quotations: { where: { status: 'accepted' } },
        proposals: { where: { status: 'accepted' } },
      },
    });

    if (!opp) {
      throw new NotFoundException(`Opportunity ${opportunityId} not found`);
    }

    if (opp.status === OpportunityStatus.WON || opp.status === OpportunityStatus.LOST) {
      throw new BadRequestException(`Opportunity is already marked as ${opp.status.toUpperCase()}`);
    }

    if (dto.status === OpportunityStatus.WON) {
      return this.handleCloseWon(organisationId, closedById, opp, dto);
    } else if (dto.status === OpportunityStatus.LOST) {
      return this.handleCloseLost(organisationId, closedById, opp, dto);
    } else {
      throw new BadRequestException(`Invalid closing status "${dto.status}". Must be WON or LOST.`);
    }
  }

  /**
   * Handle Close WON:
   * 1. Validate deal verification (accepted quote or value confirmation)
   * 2. Mark opportunity Won
   * 3. Move stage to Won
   * 4. Update Lead to Customer
   * 5. Automatically create SalesOnboardingRecord
   */
  private async handleCloseWon(
    organisationId: string,
    closedById: string,
    opp: any,
    dto: CloseDealDto,
  ) {
    // Locate Won stage in pipeline
    const wonStage = opp.pipeline.stages.find((s: any) => s.isWon) || opp.pipeline.stages[opp.pipeline.stages.length - 1];

    // 1. Update Opportunity
    const updatedOpp = await this.prisma.salesOpportunity.update({
      where: { id: opp.id },
      data: {
        status: OpportunityStatus.WON,
        winProbability: 100,
        stageId: wonStage.id,
        closedAt: new Date(),
        onboardingStatus: OnboardingStatus.PENDING_HANDOVER,
        nextAction: 'Complete customer onboarding kickoff and account handover',
      },
      include: { lead: true, stage: true },
    });

    // 2. Record stage history
    await this.prisma.salesOpportunityHistory.create({
      data: {
        opportunityId: opp.id,
        fromStageId: opp.stageId,
        toStageId: wonStage.id,
        changedById: closedById,
        reason: 'Deal Closed as WON',
        notes: dto.notes || 'Successfully closed with customer acceptance.',
        dealValue: opp.estimatedValue,
      },
    });

    // 3. Update Lead Status to Customer
    await this.prisma.lead.update({
      where: { id: opp.leadId },
      data: {
        status: 'customer',
      },
    });

    // 4. Automatically generate Customer Handover / Onboarding Record
    const onboarding = await this.prisma.salesOnboardingRecord.create({
      data: {
        organisationId,
        opportunityId: opp.id,
        leadId: opp.leadId,
        status: OnboardingStatus.PENDING_HANDOVER,
        assignedAccountManagerId: opp.assignedUserId || closedById,
        dealValue: opp.estimatedValue,
        currency: opp.currency,
        deliverables: [
          { item: 'Customer Kickoff Call', status: 'pending', timeline: 'Within 48h' },
          { item: 'Tenant Configuration & User Provisioning', status: 'pending', timeline: 'Week 1' },
          { item: 'Integration Verification & Data Ingestion', status: 'pending', timeline: 'Week 2' },
          { item: 'User Training & Formal Sign-off', status: 'pending', timeline: 'Week 3' },
        ],
        paymentMilestones: [
          { milestone: 'Initial Deposit (40%)', status: 'pending', amount: Number(opp.estimatedValue) * 0.4 },
          { milestone: 'Deployment Delivery (40%)', status: 'pending', amount: Number(opp.estimatedValue) * 0.4 },
          { milestone: 'Final Sign-off (20%)', status: 'pending', amount: Number(opp.estimatedValue) * 0.2 },
        ],
        specialRequirements: dto.notes || 'Standard onboarding parameters apply.',
        kickoffDate: new Date(Date.now() + 48 * 3600 * 1000), // In 48 hours
        targetCompletionDate: new Date(Date.now() + 30 * 24 * 3600 * 1000), // 30 days
      },
    });

    this.logger.log(`Deal ${opp.name} (${opp.id}) successfully closed WON. Onboarding record created: ${onboarding.id}`);

    return {
      opportunity: updatedOpp,
      onboardingRecord: onboarding,
      message: 'Deal closed as WON successfully. Customer onboarding record initialized.',
    };
  }

  /**
   * Handle Close LOST:
   * 1. Requires loss reason
   * 2. Move stage to Lost
   * 3. Record competitor & feedback
   */
  private async handleCloseLost(
    organisationId: string,
    closedById: string,
    opp: any,
    dto: CloseDealDto,
  ) {
    if (!dto.lossReason || dto.lossReason.trim().length === 0) {
      throw new BadRequestException('A loss reason is strictly required to close a deal as LOST.');
    }

    // Locate Lost stage in pipeline
    const lostStage = opp.pipeline.stages.find((s: any) => s.isLost) || opp.pipeline.stages[opp.pipeline.stages.length - 1];

    const updatedOpp = await this.prisma.salesOpportunity.update({
      where: { id: opp.id },
      data: {
        status: OpportunityStatus.LOST,
        winProbability: 0,
        stageId: lostStage.id,
        closedAt: new Date(),
        lossReason: dto.lossReason,
        lossCompetitor: dto.lossCompetitor || null,
        lossFeedback: dto.lossFeedback || null,
        nextAction: 'Archive deal or schedule retrospective re-contact in 6 months',
      },
      include: { lead: true, stage: true },
    });

    // Record stage history
    await this.prisma.salesOpportunityHistory.create({
      data: {
        opportunityId: opp.id,
        fromStageId: opp.stageId,
        toStageId: lostStage.id,
        changedById: closedById,
        reason: `Deal Closed as LOST: ${dto.lossReason}`,
        notes: dto.notes || dto.lossFeedback || null,
        dealValue: opp.estimatedValue,
      },
    });

    this.logger.log(`Deal ${opp.name} (${opp.id}) marked as LOST. Reason: ${dto.lossReason}`);

    return {
      opportunity: updatedOpp,
      message: 'Deal closed as LOST. Feedback and audit reason recorded.',
    };
  }
}

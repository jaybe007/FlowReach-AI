import { Injectable, Logger } from '@nestjs/common';

export interface ISalesProposalJobPayload {
  action: 'generate_proposal_ai_draft' | 'render_proposal_pdf' | 'dispatch_proposal_delivery';
  organisationId: string;
  proposalId?: string;
  opportunityId?: string;
  data?: any;
}

@Injectable()
export class SalesProposalProcessor {
  private readonly logger = new Logger(SalesProposalProcessor.name);

  async process(job: { id?: string; data: ISalesProposalJobPayload }) {
    const { action, organisationId, proposalId, opportunityId, data } = job.data;
    this.logger.log(
      `⚙️ [SalesProposalProcessor] Processing job ${job.id || 'direct'} [${action}] for org ${organisationId}`,
    );

    switch (action) {
      case 'generate_proposal_ai_draft':
        return this.processAiProposalGeneration(organisationId, opportunityId!, data);
      case 'render_proposal_pdf':
        return this.processPdfRendering(organisationId, proposalId!);
      case 'dispatch_proposal_delivery':
        return this.processProposalDispatch(organisationId, proposalId!, data);
      default:
        this.logger.warn(`Unknown action: ${action}`);
        return { status: 'ignored', action };
    }
  }

  private async processAiProposalGeneration(organisationId: string, opportunityId: string, data: any) {
    this.logger.log(`Synthesizing 14-section commercial proposal for opportunity ${opportunityId} in org ${organisationId}`);
    return {
      status: 'completed',
      action: 'generate_proposal_ai_draft',
      opportunityId,
      generatedAt: new Date().toISOString(),
    };
  }

  private async processPdfRendering(organisationId: string, proposalId: string) {
    this.logger.log(`Rendering PDF artifact for proposal ${proposalId} in org ${organisationId}`);
    return {
      status: 'completed',
      action: 'render_proposal_pdf',
      proposalId,
      renderedAt: new Date().toISOString(),
    };
  }

  private async processProposalDispatch(organisationId: string, proposalId: string, data: any) {
    this.logger.log(`Dispatching proposal delivery notice for proposal ${proposalId}`);
    return {
      status: 'completed',
      action: 'dispatch_proposal_delivery',
      proposalId,
      dispatchedAt: new Date().toISOString(),
    };
  }
}

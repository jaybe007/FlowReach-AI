// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW AI REQUIREMENTS SERVICE
// Requirements completeness analysis, gap detection, ambiguity resolution,
// interactive clarification questioning & requirements persistence.
// ==============================================================================

import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  AI_CLARIFICATION_CATEGORY,
  AI_SESSION_STATUS,
  IWorkflowIntermediateRepresentation,
} from '@flowreach/shared';

export interface IClarificationQuestionProposal {
  questionKey: string;
  questionText: string;
  category: string;
  options: string[];
  allowsCustomInput: boolean;
}

export interface IRequirementsAnalysisResult {
  isComplete: boolean;
  missingItems: string[];
  ambiguities: string[];
  dangerousOperations: string[];
  clarificationQuestions: IClarificationQuestionProposal[];
}

@Injectable()
export class EnterpriseWorkflowAiRequirementsService {
  private readonly logger = new Logger(EnterpriseWorkflowAiRequirementsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Analyzes an intermediate representation to identify gaps, ambiguities,
   * unconfigured credentials, and dangerous operations.
   */
  public analyzeRequirements(
    ir: IWorkflowIntermediateRepresentation,
  ): IRequirementsAnalysisResult {
    const missingItems: string[] = [];
    const ambiguities: string[] = [];
    const dangerousOperations: string[] = [];
    const clarificationQuestions: IClarificationQuestionProposal[] = [];

    // 1. Trigger validation
    if (!ir.trigger || !ir.trigger.type) {
      missingItems.push('Initiating trigger event not defined.');
      clarificationQuestions.push({
        questionKey: 'trigger_type',
        questionText: 'What exact event should trigger this workflow?',
        category: AI_CLARIFICATION_CATEGORY.TRIGGER,
        options: ['New Lead Created in CRM', 'Inbound Webhook Received', 'Scheduled Cron Timer', 'Form Submitted'],
        allowsCustomInput: true,
      });
    }

    // 2. Action validation
    if (!ir.actions || ir.actions.length === 0) {
      missingItems.push('No executable workflow actions were identified.');
      clarificationQuestions.push({
        questionKey: 'primary_action',
        questionText: 'What primary action should be performed once triggered?',
        category: AI_CLARIFICATION_CATEGORY.GENERAL,
        options: ['Assign to Sales Representative', 'Send Notification Email/Telegram', 'Update CRM Record', 'Invoke Custom REST API'],
        allowsCustomInput: true,
      });
    }

    // 3. Approval role validation
    for (const app of ir.approvals || []) {
      if (!app.requiredRole) {
        ambiguities.push(`Approval '${app.title}' has no designated reviewer role.`);
        clarificationQuestions.push({
          questionKey: `approval_role_${app.approvalKey}`,
          questionText: `Which managerial role must approve: '${app.title}'?`,
          category: AI_CLARIFICATION_CATEGORY.APPROVAL,
          options: ['Department Manager', 'Sales Director', 'Finance Lead', 'Executive Administrator'],
          allowsCustomInput: true,
        });
      }
    }

    // 4. Escalation SLA validation
    if ((ir.delays && ir.delays.length > 0) || (ir.escalations && ir.escalations.length > 0)) {
      const hasCalendar = ir.delays?.some((d) => d.businessCalendar);
      if (!hasCalendar) {
        ambiguities.push('Delay/SLA timer does not specify a business operating calendar.');
        clarificationQuestions.push({
          questionKey: 'sla_calendar',
          questionText: 'Should the SLA deadline use Standard Business Hours or continuous 24x7 time?',
          category: AI_CLARIFICATION_CATEGORY.SLA,
          options: ['Standard Business Hours (Mon-Fri 09:00-17:00)', 'Continuous 24x7 Elapsed Time'],
          allowsCustomInput: false,
        });
      }
    }

    // 5. Potentially dangerous operations
    for (const act of ir.actions || []) {
      const actName = act.actionName.toLowerCase();
      if (actName.includes('delete') || actName.includes('refund') || actName.includes('bulk')) {
        dangerousOperations.push(
          `Action '${act.actionKey}' (${act.actionName}) involves high-impact modifications.`,
        );
        if (!ir.approvals || ir.approvals.length === 0) {
          clarificationQuestions.push({
            questionKey: `require_approval_for_${act.actionKey}`,
            questionText: `Action '${act.description}' involves financial or bulk modifications. Should a human approval gate be required before execution?`,
            category: AI_CLARIFICATION_CATEGORY.APPROVAL,
            options: ['Yes, require Manager Approval before execution (Recommended)', 'No, execute autonomously'],
            allowsCustomInput: false,
          });
        }
      }
    }

    const isComplete = missingItems.length === 0 && clarificationQuestions.length === 0;

    return {
      isComplete,
      missingItems,
      ambiguities,
      dangerousOperations,
      clarificationQuestions,
    };
  }

  /**
   * Persists analyzed requirements and any generated clarification questions.
   */
  async persistRequirementsAndClarifications(
    organisationId: string,
    sessionId: string,
    ir: IWorkflowIntermediateRepresentation,
    analysis: IRequirementsAnalysisResult,
  ) {
    // 1. Create or update AI Requirement record
    const requirement = await this.prisma.enterpriseWorkflowAiRequirement.create({
      data: {
        sessionId,
        organisationId,
        businessObjective: ir.businessObjective,
        triggerDefinition: ir.trigger as any,
        actionsDefinition: ir.actions as any,
        conditionsDefinition: ir.conditions as any,
        delaysDefinition: ir.delays as any,
        approvalsDefinition: ir.approvals as any,
        escalationsDefinition: ir.escalations as any,
        integrationsNeeded: ir.integrations as any,
        completionCondition: ir.completionCondition,
        failureCondition: ir.failureCondition,
        isComplete: analysis.isComplete,
        confidenceScore: ir.confidenceScore,
        rawInterpretation: ir as any,
      },
    });

    // 2. Persist clarification questions if any
    if (analysis.clarificationQuestions.length > 0) {
      await this.prisma.enterpriseWorkflowAiClarification.createMany({
        data: analysis.clarificationQuestions.map((q) => ({
          sessionId,
          organisationId,
          questionKey: q.questionKey,
          questionText: q.questionText,
          category: q.category,
          options: q.options as any,
          allowsCustomInput: q.allowsCustomInput,
        })),
      });

      // Update session status to CLARIFICATION_REQUIRED
      await this.prisma.enterpriseWorkflowAiSession.update({
        where: { id: sessionId },
        data: { status: AI_SESSION_STATUS.CLARIFICATION_REQUIRED },
      });
    }

    return requirement;
  }

  /**
   * Retrieves pending clarification questions for an active AI session.
   */
  async getPendingClarifications(organisationId: string, sessionId: string) {
    const session = await this.prisma.enterpriseWorkflowAiSession.findFirst({
      where: { id: sessionId, organisationId },
    });

    if (!session) {
      throw new NotFoundException(`AI session '${sessionId}' not found.`);
    }

    return this.prisma.enterpriseWorkflowAiClarification.findMany({
      where: {
        sessionId,
        organisationId,
        isAnswered: false,
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  /**
   * Submits an answer to a clarification question and updates the session requirement model.
   */
  async answerClarification(
    organisationId: string,
    sessionId: string,
    questionId: string,
    answer: string,
  ) {
    const clarification = await this.prisma.enterpriseWorkflowAiClarification.findFirst({
      where: {
        id: questionId,
        sessionId,
        organisationId,
      },
    });

    if (!clarification) {
      throw new NotFoundException(`Clarification question '${questionId}' not found in session.`);
    }

    const updated = await this.prisma.enterpriseWorkflowAiClarification.update({
      where: { id: questionId },
      data: {
        selectedAnswer: answer,
        isAnswered: true,
        answeredAt: new Date(),
      },
    });

    // Check if any clarifications remain unanswered
    const remainingCount = await this.prisma.enterpriseWorkflowAiClarification.count({
      where: {
        sessionId,
        organisationId,
        isAnswered: false,
      },
    });

    if (remainingCount === 0) {
      // All answered: advance session status
      await this.prisma.enterpriseWorkflowAiSession.update({
        where: { id: sessionId },
        data: { status: AI_SESSION_STATUS.IN_PROGRESS },
      });

      // Update requirement isComplete flag
      await this.prisma.enterpriseWorkflowAiRequirement.updateMany({
        where: { sessionId, organisationId },
        data: { isComplete: true },
      });
    }

    return updated;
  }
}

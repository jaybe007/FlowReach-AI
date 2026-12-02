// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW AI INTERPRETER SERVICE
// Natural language business process interpretation, intent extraction,
// intermediate AST generation & multi-turn refinement.
// ==============================================================================

import { Injectable, Logger } from '@nestjs/common';
import {
  AI_FEATURE_TYPE,
  IWorkflowIntermediateRepresentation,
} from '@flowreach/shared';
import { EnterpriseWorkflowAiProviderService } from './enterprise-workflow-ai-provider.service';

@Injectable()
export class EnterpriseWorkflowAiInterpreterService {
  private readonly logger = new Logger(EnterpriseWorkflowAiInterpreterService.name);

  constructor(private readonly providerService: EnterpriseWorkflowAiProviderService) {}

  /**
   * Interprets free-form natural language business instructions into a structured
   * intermediate representation conforming to Phase 21 execution semantics.
   */
  async interpretPrompt(
    organisationId: string,
    prompt: string,
    userId?: string,
    sessionId?: string,
    preferredProvider?: string,
  ): Promise<IWorkflowIntermediateRepresentation> {
    const sanitizedPrompt = this.providerService.sanitizePrompt(prompt);

    const systemPrompt = `You are the Principal Enterprise Workflow Architect for FlowReach AI.
Your objective is to parse user business instructions into a structured workflow representation.

The available domain adapters are:
- 'crm': Lead management, contact updates, stage transitions, task assignments.
- 'sales': Deal creation, quote generation, pipeline progressions.
- 'marketing': Campaign enrollment, message dispatches, audience tagging.
- 'support': Ticket triage, priority updates, customer escalations.
- 'operations': Notification dispatches, team assignments, inventory updates.
- 'finance': Invoice generation, payment verification, refund processing.
- 'hr': Onboarding tasks, leave requests, employee records.
- 'custom_api': External REST webhooks and third-party integrations.

Return ONLY a valid JSON object matching this schema:
{
  "businessObjective": "Clear 1-sentence summary of the business process",
  "trigger": {
    "type": "e.g. crm.lead_created, webhook, schedule, payment_received",
    "sourceDomain": "crm | sales | marketing | support | operations | finance | hr | custom_api",
    "eventFilter": {},
    "description": "Trigger explanation"
  },
  "actions": [
    {
      "actionKey": "snake_case_key",
      "domainAdapter": "crm | sales | marketing | support | operations | finance | hr | custom_api",
      "actionName": "specific action method",
      "description": "Action summary",
      "requiredInputs": {},
      "dependsOn": ["prior_actionKey"]
    }
  ],
  "conditions": [
    {
      "conditionKey": "snake_case_key",
      "expression": "AST expression or comparison, e.g. lead.score > 80",
      "trueBranchNext": "actionKey_or_stepKey",
      "falseBranchNext": "actionKey_or_stepKey"
    }
  ],
  "delays": [
    {
      "delayKey": "snake_case_key",
      "durationMinutes": 1440,
      "businessCalendar": "STANDARD_BUSINESS_HOURS or 24x7"
    }
  ],
  "approvals": [
    {
      "approvalKey": "snake_case_key",
      "title": "Approval Title",
      "requiredRole": "e.g. manager, executive, legal",
      "consensusPolicy": "ALL_APPROVE | ANY_APPROVE | MAJORITY_APPROVE | FIRST_RESPONSE",
      "timeoutHours": 24
    }
  ],
  "escalations": [
    {
      "escalationKey": "snake_case_key",
      "triggerCondition": "Condition triggering escalation",
      "action": "REMINDER | REASSIGN_MANAGER | REASSIGN_ROLE | ADMIN_INTERVENE | AUTO_CANCEL",
      "targetRole": "Role to escalate to"
    }
  ],
  "integrations": ["list", "of", "domain", "adapters"],
  "completionCondition": "What marks the workflow as completed",
  "failureCondition": "What marks the workflow as failed",
  "confidenceScore": 0.95
}`;

    const completion = await this.providerService.complete(
      organisationId,
      AI_FEATURE_TYPE.INTERPRETATION,
      {
        systemPrompt,
        userPrompt: sanitizedPrompt,
        jsonMode: true,
        temperature: 0.1,
      },
      userId,
      sessionId,
      preferredProvider,
    );

    if (completion.parsedJson && completion.parsedJson.businessObjective) {
      return this.normalizeIntermediateRepresentation(completion.parsedJson, sanitizedPrompt);
    }

    // Deterministic fallback parser
    return this.fallbackRuleInterpreter(sanitizedPrompt);
  }

  /**
   * Normalizes model JSON to guarantee all required fields and arrays exist.
   */
  private normalizeIntermediateRepresentation(
    raw: any,
    prompt: string,
  ): IWorkflowIntermediateRepresentation {
    return {
      businessObjective: raw.businessObjective || prompt.slice(0, 100),
      trigger: {
        type: raw.trigger?.type || 'webhook',
        sourceDomain: raw.trigger?.sourceDomain || 'operations',
        eventFilter: raw.trigger?.eventFilter || {},
        description: raw.trigger?.description || 'Workflow initiating event',
      },
      actions: Array.isArray(raw.actions) ? raw.actions : [],
      conditions: Array.isArray(raw.conditions) ? raw.conditions : [],
      delays: Array.isArray(raw.delays) ? raw.delays : [],
      approvals: Array.isArray(raw.approvals) ? raw.approvals : [],
      escalations: Array.isArray(raw.escalations) ? raw.escalations : [],
      integrations: Array.isArray(raw.integrations) ? raw.integrations : ['operations'],
      completionCondition: raw.completionCondition || 'All path branches completed',
      failureCondition: raw.failureCondition || 'Step execution error or SLA breach',
      confidenceScore: typeof raw.confidenceScore === 'number' ? raw.confidenceScore : 0.85,
    };
  }

  /**
   * Deterministic rule-based fallback interpreter for offline and resilient execution.
   */
  public fallbackRuleInterpreter(prompt: string): IWorkflowIntermediateRepresentation {
    const p = prompt.toLowerCase();

    // 1. Quotation & Sales Lead Flow
    if (p.includes('quotation') || (p.includes('quote') && p.includes('sales'))) {
      return {
        businessObjective: 'Automated quotation lead triage, representative assignment, and manager escalation',
        trigger: {
          type: 'crm.lead_created',
          sourceDomain: 'crm',
          eventFilter: { formType: 'quotation_request' },
          description: 'Triggered when a customer submits a quotation request form',
        },
        actions: [
          {
            actionKey: 'assign_representative',
            domainAdapter: 'crm',
            actionName: 'assign_lead',
            description: 'Assigns request to available sales representative via round-robin',
            requiredInputs: { strategy: 'ROUND_ROBIN', targetRole: 'sales_rep' },
          },
          {
            actionKey: 'notify_sales_manager',
            domainAdapter: 'operations',
            actionName: 'send_notification',
            description: 'Alerts sales manager with quote details',
            requiredInputs: { priority: 'HIGH', channel: 'TELEGRAM_OR_EMAIL' },
            dependsOn: ['assign_representative'],
          },
        ],
        conditions: [
          {
            conditionKey: 'evaluate_rep_contact',
            expression: "lead.contactStatus == 'CONTACTED'",
            trueBranchNext: 'log_sla_compliance',
            falseBranchNext: 'escalate_unresponsive_lead',
          },
        ],
        delays: [
          {
            delayKey: 'wait_contact_window',
            durationMinutes: 1440, // 24 hours
            businessCalendar: 'STANDARD_BUSINESS_HOURS',
          },
        ],
        approvals: [
          {
            approvalKey: 'manager_escalation_review',
            title: 'Managerial Intervention on Overdue Quotation Follow-up',
            requiredRole: 'sales_manager',
            consensusPolicy: 'FIRST_RESPONSE',
            timeoutHours: 24,
          },
        ],
        escalations: [
          {
            escalationKey: 'sla_breach_ladder',
            triggerCondition: 'delay_elapsed_without_contact',
            action: 'REASSIGN_MANAGER',
            targetRole: 'sales_director',
          },
        ],
        integrations: ['crm', 'operations'],
        completionCondition: 'Lead successfully contacted or manager escalation completed',
        failureCondition: 'Assignment failed or communication error',
        confidenceScore: 0.95,
      };
    }

    // 2. Customer Support & Refund Approval Flow
    if (p.includes('refund') || (p.includes('support') && p.includes('ticket'))) {
      return {
        businessObjective: 'Support escalation, refund review approval and accounting ledger synchronization',
        trigger: {
          type: 'support.ticket_created',
          sourceDomain: 'support',
          eventFilter: { category: 'refund_request' },
          description: 'Triggered when a customer submits a refund claim',
        },
        actions: [
          {
            actionKey: 'verify_transaction_history',
            domainAdapter: 'finance',
            actionName: 'verify_payment',
            description: 'Verifies payment record in ledger',
            requiredInputs: { verifyDays: 30 },
          },
          {
            actionKey: 'execute_refund_payment',
            domainAdapter: 'finance',
            actionName: 'process_refund',
            description: 'Processes electronic refund upon approval',
            requiredInputs: { refundMethod: 'ORIGINAL_PAYMENT' },
            dependsOn: ['approve_refund_claim'],
          },
        ],
        conditions: [
          {
            conditionKey: 'check_refund_amount_threshold',
            expression: 'ticket.amount > 1000',
            trueBranchNext: 'executive_approval',
            falseBranchNext: 'manager_approval',
          },
        ],
        delays: [],
        approvals: [
          {
            approvalKey: 'approve_refund_claim',
            title: 'Financial Refund Approval Request',
            requiredRole: 'finance_manager',
            consensusPolicy: 'ALL_APPROVE',
            timeoutHours: 48,
          },
        ],
        escalations: [
          {
            escalationKey: 'refund_sla_warning',
            triggerCondition: 'pending_hours_exceed_36',
            action: 'REMINDER',
            targetRole: 'finance_manager',
          },
        ],
        integrations: ['support', 'finance'],
        completionCondition: 'Refund approved and executed or claim rejected with notification',
        failureCondition: 'Payment gateway error or review timeout',
        confidenceScore: 0.92,
      };
    }

    // 3. Marketing Campaign & Lead Nurturing Flow
    if (p.includes('marketing') || p.includes('campaign') || p.includes('nurture')) {
      return {
        businessObjective: 'Multi-stage omnichannel lead qualification and nurturing sequence',
        trigger: {
          type: 'marketing.form_submitted',
          sourceDomain: 'marketing',
          description: 'Triggered on promotional landing page form submission',
        },
        actions: [
          {
            actionKey: 'tag_lead_interests',
            domainAdapter: 'marketing',
            actionName: 'add_tags',
            description: 'Tags lead with campaign interest identifiers',
            requiredInputs: { tags: ['nurture_sequence', 'q4_promo'] },
          },
          {
            actionKey: 'dispatch_welcome_message',
            domainAdapter: 'marketing',
            actionName: 'send_campaign_message',
            description: 'Dispatches introductory email and SMS',
            requiredInputs: { templateId: 'welcome_v1' },
            dependsOn: ['tag_lead_interests'],
          },
        ],
        conditions: [],
        delays: [
          {
            delayKey: 'wait_two_days',
            durationMinutes: 2880,
            businessCalendar: '24x7',
          },
        ],
        approvals: [],
        escalations: [],
        integrations: ['marketing'],
        completionCondition: 'Nurture sequence delivered',
        failureCondition: 'Message bounce or delivery failure',
        confidenceScore: 0.9,
      };
    }

    // Generic Default Fallback
    return {
      businessObjective: `Automated enterprise workflow for: ${prompt.slice(0, 60)}`,
      trigger: {
        type: 'webhook',
        sourceDomain: 'operations',
        description: 'Generic incoming business event',
      },
      actions: [
        {
          actionKey: 'execute_primary_task',
          domainAdapter: 'operations',
          actionName: 'execute_task',
          description: 'Executes core workflow business task',
          requiredInputs: { instruction: prompt.slice(0, 100) },
        },
      ],
      conditions: [],
      delays: [],
      approvals: [],
      escalations: [],
      integrations: ['operations'],
      completionCondition: 'Action completed successfully',
      failureCondition: 'Step error',
      confidenceScore: 0.8,
    };
  }
}

// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOWS MODULE
// Module definition bundling definition management, graph builder, triggers, and versioning.
// ==============================================================================

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '../../prisma/prisma.module';

// Controllers
import { EnterpriseWorkflowController } from './controllers/enterprise-workflow.controller';
import { EnterpriseWorkflowTriggerController } from './controllers/enterprise-workflow-trigger.controller';
import { EnterpriseWorkflowActionController } from './controllers/enterprise-workflow-action.controller';
import { EnterpriseWorkflowExecutionController } from './controllers/enterprise-workflow-execution.controller';
import { EnterpriseWorkflowConnectorController } from './controllers/enterprise-workflow-connector.controller';
import { EnterpriseWorkflowRuleController } from './controllers/enterprise-workflow-rule.controller';
import { EnterpriseWorkflowDecisionTableController } from './controllers/enterprise-workflow-decision-table.controller';
import { EnterpriseWorkflowRuleSimulationController } from './controllers/enterprise-workflow-rule-simulation.controller';
import { EnterpriseWorkflowDistributedController } from './controllers/enterprise-workflow-distributed.controller';
import { EnterpriseWorkflowApprovalController } from './controllers/enterprise-workflow-approval.controller';
import { EnterpriseWorkflowAiController } from './controllers/enterprise-workflow-ai.controller';
import { EnterpriseWorkflowMarketplaceController } from './controllers/enterprise-workflow-marketplace.controller';

// Services
import { EnterpriseWorkflowService } from './services/enterprise-workflow.service';
import { EnterpriseWorkflowGraphService } from './services/enterprise-workflow-graph.service';
import { EnterpriseWorkflowVersionService } from './services/enterprise-workflow-version.service';
import { EnterpriseWorkflowPublishingService } from './services/enterprise-workflow-publishing.service';
import { EnterpriseWorkflowNodeRegistryService } from './services/enterprise-workflow-node-registry.service';
import { EnterpriseWorkflowTriggerService } from './services/enterprise-workflow-trigger.service';
import { EnterpriseWorkflowWebhookService } from './services/enterprise-workflow-webhook.service';
import { EnterpriseWorkflowScheduleService } from './services/enterprise-workflow-schedule.service';
import { EnterpriseWorkflowEventBusService } from './services/enterprise-workflow-event-bus.service';
import { EnterpriseWorkflowDebounceService } from './services/enterprise-workflow-debounce.service';
import { EnterpriseWorkflowInterpolationService } from './services/enterprise-workflow-interpolation.service';
import { EnterpriseWorkflowAdapterRegistryService } from './services/enterprise-workflow-adapter-registry.service';
import { EnterpriseWorkflowStepTrackerService } from './services/enterprise-workflow-step-tracker.service';
import { EnterpriseWorkflowCompensationService } from './services/enterprise-workflow-compensation.service';
import { EnterpriseWorkflowActionRunnerService } from './services/enterprise-workflow-action-runner.service';
import { EnterpriseWorkflowStateMachineService } from './services/enterprise-workflow-state-machine.service';
import { EnterpriseWorkflowLockManagerService } from './services/enterprise-workflow-lock-manager.service';
import { EnterpriseWorkflowQueueService } from './services/enterprise-workflow-queue.service';
import { EnterpriseWorkflowStepRuntimeService } from './services/enterprise-workflow-step-runtime.service';
import { EnterpriseWorkflowExecutionEngineService } from './services/enterprise-workflow-execution-engine.service';
import { EnterpriseWorkflowRecoveryService } from './services/enterprise-workflow-recovery.service';
import { EnterpriseWorkflowCredentialService } from './services/enterprise-workflow-credential.service';
import { EnterpriseWorkflowConnectorService } from './services/enterprise-workflow-connector.service';
import { EnterpriseWorkflowRateLimiterService } from './services/enterprise-workflow-rate-limiter.service';
import { EnterpriseWorkflowAstExpressionService } from './rules/ast-expression.service';
import { EnterpriseWorkflowDecisionTableEngine } from './rules/decision-table.engine';
import { EnterpriseWorkflowDecisionTreeEngine } from './rules/decision-tree.engine';
import { EnterpriseWorkflowRuleService } from './services/enterprise-workflow-rule.service';
import { EnterpriseWorkflowDecisionTableService } from './services/enterprise-workflow-decision-table.service';
import { EnterpriseWorkflowRuleSimulationService } from './services/enterprise-workflow-rule-simulation.service';
import { EnterpriseWorkflowWorkerService } from './services/enterprise-workflow-worker.service';
import { EnterpriseWorkflowOutboxService } from './services/enterprise-workflow-outbox.service';
import { EnterpriseWorkflowSagaService } from './services/enterprise-workflow-saga.service';
import { EnterpriseWorkflowDeadLetterService } from './services/enterprise-workflow-dead-letter.service';
import { EnterpriseWorkflowApprovalService } from './services/enterprise-workflow-approval.service';
import { EnterpriseWorkflowFormService } from './services/enterprise-workflow-form.service';
import { EnterpriseWorkflowSlaService } from './services/enterprise-workflow-sla.service';
import { EnterpriseWorkflowEscalationService } from './services/enterprise-workflow-escalation.service';
import { EnterpriseWorkflowApprovalTokenService } from './services/enterprise-workflow-approval-token.service';
import { EnterpriseWorkflowAiProviderService } from './services/enterprise-workflow-ai-provider.service';
import { EnterpriseWorkflowAiInterpreterService } from './services/enterprise-workflow-ai-interpreter.service';
import { EnterpriseWorkflowAiRequirementsService } from './services/enterprise-workflow-ai-requirements.service';
import { EnterpriseWorkflowAiSynthesisService } from './services/enterprise-workflow-ai-synthesis.service';
import { EnterpriseWorkflowAiOptimizationService } from './services/enterprise-workflow-ai-optimization.service';
import { EnterpriseWorkflowAiSimulationService } from './services/enterprise-workflow-ai-simulation.service';
import { EnterpriseWorkflowAiExplanationService } from './services/enterprise-workflow-ai-explanation.service';
import { EnterpriseWorkflowAiRepairService } from './services/enterprise-workflow-ai-repair.service';
import { EnterpriseWorkflowMarketplaceDiscoveryService } from './services/enterprise-workflow-marketplace-discovery.service';
import { EnterpriseWorkflowMarketplacePublishingService } from './services/enterprise-workflow-marketplace-publishing.service';
import { EnterpriseWorkflowMarketplaceImportService } from './services/enterprise-workflow-marketplace-import.service';
import { EnterpriseWorkflowMarketplaceSharingService } from './services/enterprise-workflow-marketplace-sharing.service';
import { EnterpriseWorkflowMarketplaceReviewService } from './services/enterprise-workflow-marketplace-review.service';
import { EnterpriseWorkflowMarketplaceModerationService } from './services/enterprise-workflow-marketplace-moderation.service';

// Domain Adapters
import { CrmDomainAdapter } from './adapters/crm-domain.adapter';
import { SalesDomainAdapter } from './adapters/sales-domain.adapter';
import { MarketingDomainAdapter } from './adapters/marketing-domain.adapter';
import { FinanceDomainAdapter } from './adapters/finance-domain.adapter';
import { SupportDomainAdapter } from './adapters/support-domain.adapter';
import { OperationsDomainAdapter } from './adapters/operations-domain.adapter';
import { CustomApiDomainAdapter } from './adapters/custom-api-domain.adapter';
import { HrDomainAdapter } from './adapters/hr-domain.adapter';

@Module({
  imports: [PrismaModule, ConfigModule],
  controllers: [
    EnterpriseWorkflowController,
    EnterpriseWorkflowTriggerController,
    EnterpriseWorkflowActionController,
    EnterpriseWorkflowExecutionController,
    EnterpriseWorkflowConnectorController,
    EnterpriseWorkflowRuleController,
    EnterpriseWorkflowDecisionTableController,
    EnterpriseWorkflowRuleSimulationController,
    EnterpriseWorkflowDistributedController,
    EnterpriseWorkflowApprovalController,
    EnterpriseWorkflowAiController,
    EnterpriseWorkflowMarketplaceController,
  ],
  providers: [
    EnterpriseWorkflowService,
    EnterpriseWorkflowGraphService,
    EnterpriseWorkflowVersionService,
    EnterpriseWorkflowPublishingService,
    EnterpriseWorkflowNodeRegistryService,
    EnterpriseWorkflowTriggerService,
    EnterpriseWorkflowWebhookService,
    EnterpriseWorkflowScheduleService,
    EnterpriseWorkflowEventBusService,
    EnterpriseWorkflowDebounceService,
    EnterpriseWorkflowInterpolationService,
    EnterpriseWorkflowAdapterRegistryService,
    EnterpriseWorkflowStepTrackerService,
    EnterpriseWorkflowCompensationService,
    EnterpriseWorkflowActionRunnerService,
    EnterpriseWorkflowStateMachineService,
    EnterpriseWorkflowLockManagerService,
    EnterpriseWorkflowQueueService,
    EnterpriseWorkflowStepRuntimeService,
    EnterpriseWorkflowExecutionEngineService,
    EnterpriseWorkflowRecoveryService,
    EnterpriseWorkflowCredentialService,
    EnterpriseWorkflowConnectorService,
    EnterpriseWorkflowRateLimiterService,
    EnterpriseWorkflowAstExpressionService,
    EnterpriseWorkflowDecisionTableEngine,
    EnterpriseWorkflowDecisionTreeEngine,
    EnterpriseWorkflowRuleService,
    EnterpriseWorkflowDecisionTableService,
    EnterpriseWorkflowRuleSimulationService,
    EnterpriseWorkflowWorkerService,
    EnterpriseWorkflowOutboxService,
    EnterpriseWorkflowSagaService,
    EnterpriseWorkflowDeadLetterService,
    EnterpriseWorkflowApprovalService,
    EnterpriseWorkflowFormService,
    EnterpriseWorkflowSlaService,
    EnterpriseWorkflowEscalationService,
    EnterpriseWorkflowApprovalTokenService,
    EnterpriseWorkflowAiProviderService,
    EnterpriseWorkflowAiInterpreterService,
    EnterpriseWorkflowAiRequirementsService,
    EnterpriseWorkflowAiSynthesisService,
    EnterpriseWorkflowAiOptimizationService,
    EnterpriseWorkflowAiSimulationService,
    EnterpriseWorkflowAiExplanationService,
    EnterpriseWorkflowAiRepairService,
    EnterpriseWorkflowMarketplaceDiscoveryService,
    EnterpriseWorkflowMarketplacePublishingService,
    EnterpriseWorkflowMarketplaceImportService,
    EnterpriseWorkflowMarketplaceSharingService,
    EnterpriseWorkflowMarketplaceReviewService,
    EnterpriseWorkflowMarketplaceModerationService,
    CrmDomainAdapter,
    SalesDomainAdapter,
    MarketingDomainAdapter,
    FinanceDomainAdapter,
    SupportDomainAdapter,
    OperationsDomainAdapter,
    CustomApiDomainAdapter,
    HrDomainAdapter,
  ],
  exports: [
    EnterpriseWorkflowService,
    EnterpriseWorkflowGraphService,
    EnterpriseWorkflowVersionService,
    EnterpriseWorkflowPublishingService,
    EnterpriseWorkflowNodeRegistryService,
    EnterpriseWorkflowTriggerService,
    EnterpriseWorkflowWebhookService,
    EnterpriseWorkflowScheduleService,
    EnterpriseWorkflowEventBusService,
    EnterpriseWorkflowDebounceService,
    EnterpriseWorkflowInterpolationService,
    EnterpriseWorkflowAdapterRegistryService,
    EnterpriseWorkflowStepTrackerService,
    EnterpriseWorkflowCompensationService,
    EnterpriseWorkflowActionRunnerService,
    EnterpriseWorkflowStateMachineService,
    EnterpriseWorkflowLockManagerService,
    EnterpriseWorkflowQueueService,
    EnterpriseWorkflowStepRuntimeService,
    EnterpriseWorkflowExecutionEngineService,
    EnterpriseWorkflowRecoveryService,
    EnterpriseWorkflowCredentialService,
    EnterpriseWorkflowConnectorService,
    EnterpriseWorkflowRateLimiterService,
    EnterpriseWorkflowAstExpressionService,
    EnterpriseWorkflowDecisionTableEngine,
    EnterpriseWorkflowDecisionTreeEngine,
    EnterpriseWorkflowRuleService,
    EnterpriseWorkflowDecisionTableService,
    EnterpriseWorkflowRuleSimulationService,
    EnterpriseWorkflowWorkerService,
    EnterpriseWorkflowOutboxService,
    EnterpriseWorkflowSagaService,
    EnterpriseWorkflowDeadLetterService,
    EnterpriseWorkflowApprovalService,
    EnterpriseWorkflowFormService,
    EnterpriseWorkflowSlaService,
    EnterpriseWorkflowEscalationService,
    EnterpriseWorkflowApprovalTokenService,
    EnterpriseWorkflowAiProviderService,
    EnterpriseWorkflowAiInterpreterService,
    EnterpriseWorkflowAiRequirementsService,
    EnterpriseWorkflowAiSynthesisService,
    EnterpriseWorkflowAiOptimizationService,
    EnterpriseWorkflowAiSimulationService,
    EnterpriseWorkflowAiExplanationService,
    EnterpriseWorkflowAiRepairService,
    EnterpriseWorkflowMarketplaceDiscoveryService,
    EnterpriseWorkflowMarketplacePublishingService,
    EnterpriseWorkflowMarketplaceImportService,
    EnterpriseWorkflowMarketplaceSharingService,
    EnterpriseWorkflowMarketplaceReviewService,
    EnterpriseWorkflowMarketplaceModerationService,
    CrmDomainAdapter,
    SalesDomainAdapter,
    MarketingDomainAdapter,
    FinanceDomainAdapter,
    SupportDomainAdapter,
    OperationsDomainAdapter,
    CustomApiDomainAdapter,
    HrDomainAdapter,
  ],
})
export class EnterpriseWorkflowsModule {}

// ==============================================================================
// FLOWREACH AI — WEB WORKFLOW AI API CLIENT
// API client for AI Workflow Studio, natural language prompt generation,
// clarifications, synthesis, optimizations, simulations, explanations & repairs.
// ==============================================================================

import {
  ICreateAiSessionDto,
  IInterpretPromptDto,
  ISubmitClarificationAnswerDto,
  ISynthesizeWorkflowDto,
  IRequestOptimizationDto,
  IRunAiSimulationDto,
  IAskWorkflowQuestionDto,
  IDiagnoseExecutionDto,
  IApplyRepairPatchDto,
} from '@flowreach/shared';
import { apiClient } from './client';

const BASE_PATH = '/enterprise-workflows/ai';

export const workflowAiApi = {
  // Sessions
  createSession: (dto: ICreateAiSessionDto) =>
    apiClient.post<any>(`${BASE_PATH}/sessions`, dto),

  getSession: (sessionId: string) =>
    apiClient.get<any>(`${BASE_PATH}/sessions/${sessionId}`),

  interpretPrompt: (sessionId: string, dto: IInterpretPromptDto) =>
    apiClient.post<any>(`${BASE_PATH}/sessions/${sessionId}/interpret`, dto),

  getClarifications: (sessionId: string) =>
    apiClient.get<any>(`${BASE_PATH}/sessions/${sessionId}/clarifications`),

  answerClarification: (
    sessionId: string,
    questionId: string,
    dto: ISubmitClarificationAnswerDto,
  ) =>
    apiClient.post<any>(
      `${BASE_PATH}/sessions/${sessionId}/clarifications/${questionId}/answer`,
      dto,
    ),

  synthesizeWorkflow: (sessionId: string, dto: ISynthesizeWorkflowDto) =>
    apiClient.post<any>(`${BASE_PATH}/sessions/${sessionId}/synthesize`, dto),

  applySynthesis: (sessionId: string, synthesisId: string) =>
    apiClient.post<any>(
      `${BASE_PATH}/sessions/${sessionId}/syntheses/${synthesisId}/apply`,
    ),

  // Optimizations
  generateOptimizations: (workflowId: string, dto: IRequestOptimizationDto) =>
    apiClient.post<any>(`${BASE_PATH}/workflows/${workflowId}/optimize`, dto),

  listOptimizations: (workflowId: string) =>
    apiClient.get<any>(`${BASE_PATH}/workflows/${workflowId}/optimizations`),

  applyOptimization: (workflowId: string, optimizationId: string) =>
    apiClient.post<any>(
      `${BASE_PATH}/workflows/${workflowId}/optimizations/${optimizationId}/apply`,
    ),

  // Simulation
  simulateWorkflow: (workflowId: string, dto: IRunAiSimulationDto) =>
    apiClient.post<any>(`${BASE_PATH}/workflows/${workflowId}/simulate`, dto),

  // Explanation
  explainWorkflow: (workflowId: string, dto: IAskWorkflowQuestionDto) =>
    apiClient.post<any>(`${BASE_PATH}/workflows/${workflowId}/explain`, dto),

  // Repairs
  diagnoseExecution: (executionId: string, dto: IDiagnoseExecutionDto) =>
    apiClient.post<any>(`${BASE_PATH}/executions/${executionId}/diagnose`, dto),

  applyRepairPatch: (proposalId: string, dto: IApplyRepairPatchDto) =>
    apiClient.post<any>(`${BASE_PATH}/repair-proposals/${proposalId}/apply`, dto),

  listRepairProposals: (workflowId?: string) =>
    apiClient.get<any>(
      `${BASE_PATH}/repair-proposals`,
      workflowId ? { workflowId } : undefined,
    ),

  // Usage
  getAiUsageMetrics: (feature?: string) =>
    apiClient.get<any>(`${BASE_PATH}/usage`, feature ? { feature } : undefined),
};

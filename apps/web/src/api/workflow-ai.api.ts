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

const BASE_URL = '/api/v1/enterprise-workflows/ai';

export const workflowAiApi = {
  // Sessions
  createSession: async (dto: ICreateAiSessionDto) => {
    const res = await fetch(`${BASE_URL}/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) throw new Error(`Failed to create AI session: ${res.statusText}`);
    return res.json();
  },

  getSession: async (sessionId: string) => {
    const res = await fetch(`${BASE_URL}/sessions/${sessionId}`);
    if (!res.ok) throw new Error(`Failed to get AI session: ${res.statusText}`);
    return res.json();
  },

  interpretPrompt: async (sessionId: string, dto: IInterpretPromptDto) => {
    const res = await fetch(`${BASE_URL}/sessions/${sessionId}/interpret`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) throw new Error(`Failed to interpret prompt: ${res.statusText}`);
    return res.json();
  },

  getClarifications: async (sessionId: string) => {
    const res = await fetch(`${BASE_URL}/sessions/${sessionId}/clarifications`);
    if (!res.ok) throw new Error(`Failed to get clarifications: ${res.statusText}`);
    return res.json();
  },

  answerClarification: async (
    sessionId: string,
    questionId: string,
    dto: ISubmitClarificationAnswerDto,
  ) => {
    const res = await fetch(
      `${BASE_URL}/sessions/${sessionId}/clarifications/${questionId}/answer`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto),
      },
    );
    if (!res.ok) throw new Error(`Failed to answer clarification: ${res.statusText}`);
    return res.json();
  },

  synthesizeWorkflow: async (sessionId: string, dto: ISynthesizeWorkflowDto) => {
    const res = await fetch(`${BASE_URL}/sessions/${sessionId}/synthesize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) throw new Error(`Failed to synthesize workflow: ${res.statusText}`);
    return res.json();
  },

  applySynthesis: async (sessionId: string, synthesisId: string) => {
    const res = await fetch(
      `${BASE_URL}/sessions/${sessionId}/syntheses/${synthesisId}/apply`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
    );
    if (!res.ok) throw new Error(`Failed to apply synthesis: ${res.statusText}`);
    return res.json();
  },

  // Optimizations
  generateOptimizations: async (workflowId: string, dto: IRequestOptimizationDto) => {
    const res = await fetch(`${BASE_URL}/workflows/${workflowId}/optimize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) throw new Error(`Failed to generate optimizations: ${res.statusText}`);
    return res.json();
  },

  listOptimizations: async (workflowId: string) => {
    const res = await fetch(`${BASE_URL}/workflows/${workflowId}/optimizations`);
    if (!res.ok) throw new Error(`Failed to list optimizations: ${res.statusText}`);
    return res.json();
  },

  applyOptimization: async (workflowId: string, optimizationId: string) => {
    const res = await fetch(
      `${BASE_URL}/workflows/${workflowId}/optimizations/${optimizationId}/apply`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
    );
    if (!res.ok) throw new Error(`Failed to apply optimization: ${res.statusText}`);
    return res.json();
  },

  // Simulation
  simulateWorkflow: async (workflowId: string, dto: IRunAiSimulationDto) => {
    const res = await fetch(`${BASE_URL}/workflows/${workflowId}/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) throw new Error(`Failed to simulate workflow: ${res.statusText}`);
    return res.json();
  },

  // Explanation
  explainWorkflow: async (workflowId: string, dto: IAskWorkflowQuestionDto) => {
    const res = await fetch(`${BASE_URL}/workflows/${workflowId}/explain`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) throw new Error(`Failed to explain workflow: ${res.statusText}`);
    return res.json();
  },

  // Repairs
  diagnoseExecution: async (executionId: string, dto: IDiagnoseExecutionDto) => {
    const res = await fetch(`${BASE_URL}/executions/${executionId}/diagnose`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) throw new Error(`Failed to diagnose execution: ${res.statusText}`);
    return res.json();
  },

  applyRepairPatch: async (proposalId: string, dto: IApplyRepairPatchDto) => {
    const res = await fetch(`${BASE_URL}/repair-proposals/${proposalId}/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) throw new Error(`Failed to apply repair patch: ${res.statusText}`);
    return res.json();
  },

  listRepairProposals: async (workflowId?: string) => {
    const url = workflowId
      ? `${BASE_URL}/repair-proposals?workflowId=${workflowId}`
      : `${BASE_URL}/repair-proposals`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to list repair proposals: ${res.statusText}`);
    return res.json();
  },

  // Usage
  getAiUsageMetrics: async (feature?: string) => {
    const url = feature ? `${BASE_URL}/usage?feature=${feature}` : `${BASE_URL}/usage`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to get usage metrics: ${res.statusText}`);
    return res.json();
  },
};

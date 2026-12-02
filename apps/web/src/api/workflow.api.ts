// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW API CLIENT
// Comprehensive API client for Workflow Definitions, Canvas Graph, Versions,
// Executions, Connectors, and Analytics.
// ==============================================================================

import { api } from './client';
import {
  EnterpriseWorkflowStatus,
  EnterpriseWorkflowDepartment,
  EnterpriseWorkflowCategory,
  WorkflowNodeType,
  WorkflowExecutionStatus,
  WorkflowStepStatus,
} from '@flowreach/shared';

// ------------------------------------------------------------------------------
// TypeScript Interfaces
// ------------------------------------------------------------------------------

export interface IWorkflowListItem {
  id: string;
  organisationId: string;
  name: string;
  description?: string;
  status: EnterpriseWorkflowStatus;
  department: EnterpriseWorkflowDepartment;
  category: EnterpriseWorkflowCategory;
  tags: string[];
  activeVersion: number;
  totalExecutions: number;
  successfulExecutions: number;
  failedExecutions: number;
  lastExecutedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IWorkflowStats {
  totalWorkflows: number;
  publishedWorkflows: number;
  draftWorkflows: number;
  activeWorkflows: number;
  pausedWorkflows: number;
  archivedWorkflows: number;
  totalExecutions: number;
  successfulExecutions: number;
  failedExecutions: number;
  runningExecutions: number;
  pendingApprovals: number;
  slaBreaches: number;
  avgDurationMs: number;
  successRate: number;
}

export interface IWorkflowNode {
  id: string;
  nodeKey: string;
  name: string;
  type: WorkflowNodeType | string;
  description?: string;
  x: number;
  y: number;
  config: Record<string, any>;
  retryPolicy?: {
    maxRetries?: number;
    backoffMs?: number;
    backoffStrategy?: 'EXPONENTIAL' | 'FIXED';
  };
  timeoutSeconds?: number;
  requiresApproval?: boolean;
}

export interface IWorkflowEdge {
  id: string;
  sourceNodeKey: string;
  targetNodeKey: string;
  label?: string;
  conditionExpression?: string;
  sourcePort?: string;
  targetPort?: string;
}

export interface IWorkflowGraph {
  workflowId: string;
  version: number;
  isPublished: boolean;
  definitionHash?: string;
  nodes: IWorkflowNode[];
  edges: IWorkflowEdge[];
  updatedAt?: string;
}

export interface IGraphValidationIssue {
  severity: 'ERROR' | 'WARNING' | 'INFO';
  message: string;
  nodeKey?: string;
  edgeId?: string;
}

export interface IGraphValidationResult {
  isValid: boolean;
  hasCycles: boolean;
  entryNodeKey?: string;
  terminalNodeKeys: string[];
  unreachableNodeKeys: string[];
  errors: IGraphValidationIssue[];
  warnings: IGraphValidationIssue[];
}

export interface IWorkflowVersion {
  id: string;
  version: number;
  isPublished: boolean;
  definitionHash: string;
  changeSummary?: string;
  publishedAt?: string;
  publishedBy?: string;
  createdAt: string;
  nodesCount?: number;
  edgesCount?: number;
}

export interface IVersionComparison {
  v1: number;
  v2: number;
  v1Hash: string;
  v2Hash: string;
  addedNodes: IWorkflowNode[];
  removedNodes: IWorkflowNode[];
  modifiedNodes: Array<{
    nodeKey: string;
    before: Partial<IWorkflowNode>;
    after: Partial<IWorkflowNode>;
    changes: string[];
  }>;
  addedEdges: IWorkflowEdge[];
  removedEdges: IWorkflowEdge[];
  summary: {
    nodesAddedCount: number;
    nodesRemovedCount: number;
    nodesModifiedCount: number;
    edgesAddedCount: number;
    edgesRemovedCount: number;
  };
}

export interface IWorkflowExecutionListItem {
  id: string;
  workflowId: string;
  workflow?: {
    id: string;
    name: string;
    department: string;
    category: string;
  };
  version?: {
    id: string;
    version: number;
    isPublished: boolean;
  };
  triggerType: string;
  status: WorkflowExecutionStatus;
  startedAt?: string;
  completedAt?: string;
  durationMs?: number;
  errorMessage?: string;
  errorStepKey?: string;
  createdAt: string;
}

export interface IWorkflowStepRun {
  id: string;
  nodeKey: string;
  stepName?: string;
  actionType?: string;
  status: WorkflowStepStatus;
  attemptNumber: number;
  startedAt?: string;
  completedAt?: string;
  durationMs?: number;
  inputPayload?: any;
  outputPayload?: any;
  errorMessage?: string;
  logs?: Array<{
    timestamp: string;
    level: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';
    message: string;
  }>;
}

export interface IWorkflowExecutionDetail extends IWorkflowExecutionListItem {
  contextData?: Record<string, any>;
  stepRuns: IWorkflowStepRun[];
  workflow: any;
  version: {
    id: string;
    version: number;
    isPublished: boolean;
    nodes: IWorkflowNode[];
    edges: IWorkflowEdge[];
  };
}

export interface IConnectorCatalogItem {
  type: string;
  name: string;
  category: string;
  description: string;
  authMethods: string[];
  iconUrl?: string;
  supportedActions: string[];
}

export interface IConfiguredConnector {
  id: string;
  name: string;
  type: string;
  status: 'ACTIVE' | 'ERROR' | 'INACTIVE';
  lastTestedAt?: string;
  createdAt: string;
}

export interface INodeTypeMetadata {
  type: string;
  displayName: string;
  category: 'TRIGGER' | 'ACTION' | 'LOGIC' | 'HUMAN' | 'TIMING' | 'AI' | 'ADVANCED';
  description: string;
  icon: string;
  defaultConfig: Record<string, any>;
  ports: {
    inputs: number;
    outputs: number;
    customOutputs?: string[];
  };
}

// ------------------------------------------------------------------------------
// API Methods
// ------------------------------------------------------------------------------

export const workflowApi = {
  // 1. Definition CRUD & Stats
  async getStats(): Promise<IWorkflowStats> {
    const res = await api.get<{ success?: boolean; data?: IWorkflowStats } | IWorkflowStats>(
      '/enterprise-workflows/stats',
    );
    return (res as any)?.data || res;
  },

  async listWorkflows(params?: {
    search?: string;
    department?: string;
    category?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: IWorkflowListItem[]; total: number; page: number; limit: number }> {
    const res = await api.get<any>('/enterprise-workflows', params);
    return res?.data !== undefined ? res.data : res;
  },

  async getWorkflow(id: string): Promise<IWorkflowListItem & { versions?: IWorkflowVersion[] }> {
    const res = await api.get<any>(`/enterprise-workflows/${id}`);
    return res?.data !== undefined ? res.data : res;
  },

  async createWorkflow(dto: {
    name: string;
    description?: string;
    department?: string;
    category?: string;
    tags?: string[];
  }): Promise<IWorkflowListItem> {
    const res = await api.post<any>('/enterprise-workflows', dto);
    return res?.data !== undefined ? res.data : res;
  },

  async updateWorkflow(
    id: string,
    dto: {
      name?: string;
      description?: string;
      department?: string;
      category?: string;
      tags?: string[];
      status?: string;
    },
  ): Promise<IWorkflowListItem> {
    const res = await api.patch<any>(`/enterprise-workflows/${id}`, dto);
    return res?.data !== undefined ? res.data : res;
  },

  async deleteDraftWorkflow(id: string): Promise<{ success: boolean }> {
    return api.delete(`/enterprise-workflows/${id}`);
  },

  async archiveWorkflow(id: string): Promise<IWorkflowListItem> {
    return api.post(`/enterprise-workflows/${id}/archive`);
  },

  async restoreWorkflow(id: string): Promise<IWorkflowListItem> {
    return api.post(`/enterprise-workflows/${id}/restore`);
  },

  // 2. Node Registry
  async getNodeTypes(): Promise<INodeTypeMetadata[]> {
    const res = await api.get<any>('/enterprise-workflows/node-types');
    return res?.data !== undefined ? res.data : res;
  },

  // 3. Canvas Graph Operations
  async getGraph(id: string, version?: number): Promise<IWorkflowGraph> {
    const res = await api.get<any>(
      `/enterprise-workflows/${id}/graph`,
      version ? { version } : undefined,
    );
    return res?.data !== undefined ? res.data : res;
  },

  async saveGraph(
    id: string,
    dto: {
      nodes: IWorkflowNode[];
      edges: IWorkflowEdge[];
    },
  ): Promise<IWorkflowGraph> {
    const res = await api.put<any>(`/enterprise-workflows/${id}/graph`, dto);
    return res?.data !== undefined ? res.data : res;
  },

  async addNode(id: string, dto: Partial<IWorkflowNode>): Promise<IWorkflowNode> {
    const res = await api.post<any>(`/enterprise-workflows/${id}/nodes`, dto);
    return res?.data !== undefined ? res.data : res;
  },

  async updateNode(
    id: string,
    nodeId: string,
    dto: Partial<IWorkflowNode>,
  ): Promise<IWorkflowNode> {
    const res = await api.patch<any>(`/enterprise-workflows/${id}/nodes/${nodeId}`, dto);
    return res?.data !== undefined ? res.data : res;
  },

  async removeNode(id: string, nodeId: string): Promise<{ success: boolean }> {
    return api.delete(`/enterprise-workflows/${id}/nodes/${nodeId}`);
  },

  async addEdge(id: string, dto: Partial<IWorkflowEdge>): Promise<IWorkflowEdge> {
    const res = await api.post<any>(`/enterprise-workflows/${id}/edges`, dto);
    return res?.data !== undefined ? res.data : res;
  },

  async removeEdge(id: string, edgeId: string): Promise<{ success: boolean }> {
    return api.delete(`/enterprise-workflows/${id}/edges/${edgeId}`);
  },

  async validateGraph(id: string, version?: number): Promise<IGraphValidationResult> {
    const res = await api.post<any>(
      `/enterprise-workflows/${id}/validate`,
      undefined,
      version ? ({ params: { version } } as any) : undefined,
    );
    return res?.data !== undefined ? res.data : res;
  },

  // 4. Versioning & Publishing
  async listVersions(id: string): Promise<IWorkflowVersion[]> {
    const res = await api.get<any>(`/enterprise-workflows/${id}/versions`);
    return res?.data !== undefined ? res.data : res;
  },

  async getVersion(id: string, versionId: number): Promise<IWorkflowVersion & { nodes: IWorkflowNode[]; edges: IWorkflowEdge[] }> {
    const res = await api.get<any>(`/enterprise-workflows/${id}/versions/${versionId}`);
    return res?.data !== undefined ? res.data : res;
  },

  async createDraftVersion(id: string, dto: { changeSummary?: string }): Promise<IWorkflowVersion> {
    const res = await api.post<any>(`/enterprise-workflows/${id}/versions`, dto);
    return res?.data !== undefined ? res.data : res;
  },

  async compareVersions(id: string, v1: number, v2: number): Promise<IVersionComparison> {
    const res = await api.get<any>(`/enterprise-workflows/${id}/versions/compare`, {
      v1,
      v2,
    });
    return res?.data !== undefined ? res.data : res;
  },

  async publishVersion(
    id: string,
    versionId: number,
    dto: { changeSummary?: string; activationNotes?: string },
  ): Promise<{ success: boolean; version: IWorkflowVersion }> {
    const res = await api.post<any>(
      `/enterprise-workflows/${id}/versions/${versionId}/publish`,
      dto,
    );
    return res?.data !== undefined ? res.data : res;
  },

  // 5. Executions & Monitoring
  async listExecutions(params?: {
    workflowId?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: IWorkflowExecutionListItem[]; total: number; page: number; limit: number }> {
    const res = await api.get<any>('/enterprise-workflows/executions', params);
    return res?.data !== undefined ? res.data : res;
  },

  async getExecution(id: string): Promise<IWorkflowExecutionDetail> {
    const res = await api.get<any>(`/enterprise-workflows/executions/${id}`);
    return res?.data !== undefined ? res.data : res;
  },

  async getStepHistory(id: string): Promise<{ executionId: string; count: number; data: IWorkflowStepRun[] }> {
    const res = await api.get<any>(`/enterprise-workflows/executions/${id}/steps`);
    return res?.data !== undefined ? res.data : res;
  },

  async cancelExecution(id: string, reason?: string): Promise<{ success: boolean }> {
    return api.post(`/enterprise-workflows/executions/${id}/cancel`, { reason });
  },

  async pauseExecution(id: string, reason?: string): Promise<{ success: boolean }> {
    return api.post(`/enterprise-workflows/executions/${id}/pause`, { reason });
  },

  async resumeExecution(id: string): Promise<{ success: boolean }> {
    return api.post(`/enterprise-workflows/executions/${id}/resume`);
  },

  async retryExecution(id: string, reason?: string): Promise<{ success: boolean }> {
    return api.post(`/enterprise-workflows/executions/${id}/retry`, { reason });
  },

  async getQueueMetrics(): Promise<any> {
    const res = await api.get<any>('/enterprise-workflows/executions/metrics/queues');
    return res?.data !== undefined ? res.data : res;
  },

  // 6. Connectors & External Integrations
  async getConnectorCatalog(): Promise<IConnectorCatalogItem[]> {
    const res = await api.get<any>('/enterprise-workflows/connectors/catalog');
    return res?.data !== undefined ? res.data : res;
  },

  async listConnectors(): Promise<IConfiguredConnector[]> {
    const res = await api.get<any>('/enterprise-workflows/connectors');
    return res?.data !== undefined ? res.data : res;
  },

  async testConnector(id: string): Promise<{ success: boolean; latencyMs?: number; message?: string }> {
    const res = await api.post<any>(`/enterprise-workflows/connectors/${id}/test`);
    return res?.data !== undefined ? res.data : res;
  },
};

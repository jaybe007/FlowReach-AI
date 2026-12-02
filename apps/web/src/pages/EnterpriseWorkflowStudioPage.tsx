// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW STUDIO MASTER PAGE
// Phase 21, Stage 11: Unified Web Application & Visual Orchestration Workstation.
// ==============================================================================

import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Workflow,
  Sparkles,
  Activity,
  Shield,
  Layers,
  BarChart3,
  Share2,
  Plus,
  GitBranch,
  ShoppingBag,
} from 'lucide-react';
import { WorkflowStudioDashboard } from './workflow-studio/WorkflowStudioDashboard';
import { VisualWorkflowCanvas } from './workflow-studio/VisualWorkflowCanvas';
import { WorkflowExecutionsMonitor } from './workflow-studio/WorkflowExecutionsMonitor';
import { WorkflowVersionsComparison } from './workflow-studio/WorkflowVersionsComparison';
import { WorkflowTemplatesLibrary } from './workflow-studio/WorkflowTemplatesLibrary';
import { WorkflowMarketplaceView } from './workflow-studio/WorkflowMarketplaceView';
import { WorkflowAnalyticsView } from './workflow-studio/WorkflowAnalyticsView';
import { WorkflowIntegrationsView } from './workflow-studio/WorkflowIntegrationsView';
import { AiWorkflowStudioPage } from './AiWorkflowStudioPage';
import { EnterpriseWorkflowApprovalsPage } from './EnterpriseWorkflowApprovalsPage';
import { workflowApi, IWorkflowListItem } from '../api/workflow.api';

export type StudioTab =
  | 'dashboard'
  | 'designer'
  | 'ai-studio'
  | 'executions'
  | 'approvals'
  | 'versions'
  | 'templates'
  | 'marketplace'
  | 'analytics'
  | 'integrations';

interface EnterpriseWorkflowStudioPageProps {
  initialTab?: StudioTab;
  initialWorkflowId?: string;
}

export const EnterpriseWorkflowStudioPage: React.FC<EnterpriseWorkflowStudioPageProps> = ({
  initialTab = 'dashboard',
  initialWorkflowId,
}) => {
  const [activeTab, setActiveTab] = useState<StudioTab>(initialTab);
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string>(
    initialWorkflowId || 'wf-demo-1',
  );
  const [workflows, setWorkflows] = useState<IWorkflowListItem[]>([]);
  const [currentWorkflow, setCurrentWorkflow] = useState<IWorkflowListItem | null>(null);

  useEffect(() => {
    workflowApi.listWorkflows().then((res) => {
      const items = res.items || [];
      setWorkflows(items);
      if (items.length > 0 && !selectedWorkflowId) {
        setSelectedWorkflowId(items[0].id);
      }
    }).catch(() => {
      // fallback
    });
  }, []);

  useEffect(() => {
    if (selectedWorkflowId) {
      workflowApi.getWorkflow(selectedWorkflowId).then((w) => {
        setCurrentWorkflow(w);
      }).catch(() => {
        setCurrentWorkflow({
          id: selectedWorkflowId,
          organisationId: 'org-default',
          name: 'Enterprise Lead Scoring & VIP Routing',
          status: 'active' as any,
          department: 'sales' as any,
          category: 'general' as any,
          tags: ['leads', 'crm'],
          activeVersion: 2,
          totalExecutions: 245,
          successfulExecutions: 238,
          failedExecutions: 7,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      });
    }
  }, [selectedWorkflowId]);

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto min-h-screen">
      {/* Studio Master Navigation Header */}
      <div className="bg-surface-900 border border-slate-800 rounded-2xl px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center text-white font-black text-lg shadow-lg shadow-brand-600/30">
            <Workflow className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-brand-400 uppercase tracking-wider">
                Enterprise Workflow Studio
              </span>
              <span className="text-slate-600">•</span>
              <span className="text-xs text-slate-400 font-mono">Phase 21</span>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <select
                value={selectedWorkflowId}
                onChange={(e) => setSelectedWorkflowId(e.target.value)}
                className="bg-surface-950 border border-slate-800 rounded-lg text-xs font-bold text-white px-3 py-1 focus:outline-none focus:border-brand-500"
              >
                {workflows.length === 0 ? (
                  <option value="wf-demo-1">Enterprise Lead Scoring & VIP Routing (v2)</option>
                ) : (
                  workflows.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} (v{w.activeVersion})
                    </option>
                  ))
                )}
              </select>
              {currentWorkflow && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  {currentWorkflow.status.toUpperCase()}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Tab Navigation Menu */}
        <div className="flex items-center bg-surface-950 border border-slate-800 rounded-xl p-1 overflow-x-auto text-xs max-w-full">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-3 py-1.5 rounded-lg font-medium flex items-center gap-1.5 transition-all shrink-0 ${
              activeTab === 'dashboard'
                ? 'bg-brand-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </button>

          <button
            onClick={() => setActiveTab('designer')}
            className={`px-3 py-1.5 rounded-lg font-medium flex items-center gap-1.5 transition-all shrink-0 ${
              activeTab === 'designer'
                ? 'bg-brand-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Workflow className="w-3.5 h-3.5" />
            <span>Visual Designer</span>
          </button>

          <button
            onClick={() => setActiveTab('ai-studio')}
            className={`px-3 py-1.5 rounded-lg font-medium flex items-center gap-1.5 transition-all shrink-0 ${
              activeTab === 'ai-studio'
                ? 'bg-violet-600 text-white shadow-md'
                : 'text-slate-400 hover:text-violet-300'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-violet-400" />
            <span>AI Studio</span>
          </button>

          <button
            onClick={() => setActiveTab('executions')}
            className={`px-3 py-1.5 rounded-lg font-medium flex items-center gap-1.5 transition-all shrink-0 ${
              activeTab === 'executions'
                ? 'bg-brand-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Live Monitor</span>
          </button>

          <button
            onClick={() => setActiveTab('approvals')}
            className={`px-3 py-1.5 rounded-lg font-medium flex items-center gap-1.5 transition-all shrink-0 ${
              activeTab === 'approvals'
                ? 'bg-amber-600 text-white shadow-md'
                : 'text-slate-400 hover:text-amber-300'
            }`}
          >
            <Shield className="w-3.5 h-3.5 text-amber-400" />
            <span>Approvals</span>
          </button>

          <button
            onClick={() => setActiveTab('versions')}
            className={`px-3 py-1.5 rounded-lg font-medium flex items-center gap-1.5 transition-all shrink-0 ${
              activeTab === 'versions'
                ? 'bg-brand-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>Versions & Diff</span>
          </button>

          <button
            onClick={() => setActiveTab('templates')}
            className={`px-3 py-1.5 rounded-lg font-medium flex items-center gap-1.5 transition-all shrink-0 ${
              activeTab === 'templates'
                ? 'bg-brand-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Blueprints</span>
          </button>

          <button
            onClick={() => setActiveTab('marketplace')}
            className={`px-3 py-1.5 rounded-lg font-medium flex items-center gap-1.5 transition-all shrink-0 ${
              activeTab === 'marketplace'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-emerald-300'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5 text-emerald-400" />
            <span>Marketplace</span>
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`px-3 py-1.5 rounded-lg font-medium flex items-center gap-1.5 transition-all shrink-0 ${
              activeTab === 'analytics'
                ? 'bg-brand-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Analytics</span>
          </button>

          <button
            onClick={() => setActiveTab('integrations')}
            className={`px-3 py-1.5 rounded-lg font-medium flex items-center gap-1.5 transition-all shrink-0 ${
              activeTab === 'integrations'
                ? 'bg-brand-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Connectors</span>
          </button>
        </div>
      </div>

      {/* Render Active Studio Subsystem */}
      {activeTab === 'dashboard' && (
        <WorkflowStudioDashboard
          onOpenDesigner={(id) => {
            if (id) setSelectedWorkflowId(id);
            setActiveTab('designer');
          }}
          onOpenAiStudio={() => setActiveTab('ai-studio')}
          onOpenTemplates={() => setActiveTab('templates')}
          onOpenExecutions={(id) => {
            if (id) setSelectedWorkflowId(id);
            setActiveTab('executions');
          }}
          onOpenApprovals={() => setActiveTab('approvals')}
        />
      )}

      {activeTab === 'designer' && (
        <VisualWorkflowCanvas
          workflowId={selectedWorkflowId}
          workflowName={currentWorkflow?.name || 'Enterprise Workflow'}
          activeVersion={currentWorkflow?.activeVersion || 1}
          isPublished={currentWorkflow?.status === 'active'}
          onPublishRequested={(ver) => {
            if (confirm(`Publish workflow version v${ver} to live production?`)) {
              workflowApi.publishVersion(selectedWorkflowId, ver, {
                changeSummary: 'Verified and authorized in Visual Workflow Studio',
              }).then(() => {
                alert(`Version v${ver} published successfully!`);
                setActiveTab('dashboard');
              }).catch((e) => alert(`Publish error: ${e.message}`));
            }
          }}
          onOpenAiStudio={() => setActiveTab('ai-studio')}
        />
      )}

      {activeTab === 'ai-studio' && (
        <div className="space-y-4">
          <div className="p-3 bg-violet-500/10 border border-violet-500/20 rounded-xl text-violet-300 text-xs flex items-center gap-2">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>
              <strong>AI Orchestration Active:</strong> Describe business logic in plain English to generate canonical DAGs, run simulations, and review optimizations.
            </span>
          </div>
          <AiWorkflowStudioPage />
        </div>
      )}

      {activeTab === 'executions' && (
        <WorkflowExecutionsMonitor
          initialWorkflowId={selectedWorkflowId}
          onOpenDesigner={(id) => {
            setSelectedWorkflowId(id);
            setActiveTab('designer');
          }}
          onOpenAiDiagnostics={(execId) => {
            setActiveTab('ai-studio');
          }}
        />
      )}

      {activeTab === 'approvals' && (
        <div className="space-y-4">
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-300 text-xs flex items-center gap-2">
            <Shield className="w-4 h-4 shrink-0" />
            <span>
              <strong>Human-in-the-Loop Center:</strong> Review pending approval decisions, active delegations, and SLA countdowns.
            </span>
          </div>
          <EnterpriseWorkflowApprovalsPage />
        </div>
      )}

      {activeTab === 'versions' && (
        <WorkflowVersionsComparison
          workflowId={selectedWorkflowId}
          onOpenDesignerWithVersion={(ver) => setActiveTab('designer')}
          onDraftCreated={() => setActiveTab('designer')}
        />
      )}

      {activeTab === 'templates' && (
        <WorkflowTemplatesLibrary
          onInstantiateTemplate={(createdId) => {
            setSelectedWorkflowId(createdId);
            setActiveTab('designer');
          }}
        />
      )}

      {activeTab === 'marketplace' && (
        <WorkflowMarketplaceView
          onOpenDesigner={(importedWorkflowId) => {
            setSelectedWorkflowId(importedWorkflowId);
            setActiveTab('designer');
          }}
        />
      )}

      {activeTab === 'analytics' && <WorkflowAnalyticsView />}

      {activeTab === 'integrations' && <WorkflowIntegrationsView />}
    </div>
  );
};

// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW TEMPLATE LIBRARY
// Module 7: Curated domain templates with visual preview and 1-click instantiation.
// ==============================================================================

import React, { useState } from 'react';
import {
  Sparkles,
  Layers,
  ArrowRight,
  CheckCircle2,
  DollarSign,
  Users,
  Megaphone,
  LifeBuoy,
  ShieldCheck,
  Server,
  Zap,
  Play,
  Clock,
} from 'lucide-react';
import { workflowApi } from '../../api/workflow.api';

interface TemplateCard {
  id: string;
  name: string;
  category: 'sales' | 'marketing' | 'cs' | 'finance' | 'security' | 'it';
  department: string;
  description: string;
  nodeCount: number;
  complexity: 'Simple' | 'Intermediate' | 'Enterprise';
  requiredIntegrations: string[];
  nodesPreview: string[];
}

const CURATED_TEMPLATES: TemplateCard[] = [
  {
    id: 'tmpl-sales-vip',
    name: 'VIP Lead Scoring & Immediate Rep Assignment',
    category: 'sales',
    department: 'sales',
    description: 'Calculates ICP score on lead creation, routes scores ≥ 85 to Director for approval, and alerts VIP sales reps on Telegram.',
    nodeCount: 5,
    complexity: 'Intermediate',
    requiredIntegrations: ['CRM Adapter', 'Telegram Bot', 'Human Approval'],
    nodesPreview: ['Inbound Webhook', 'Score ICP Rule', 'Manager Approval', 'CRM Assign Rep', 'Telegram Alert'],
  },
  {
    id: 'tmpl-finance-refund',
    name: 'Multi-Level Customer Refund Clearance (SLA Timed)',
    category: 'finance',
    department: 'finance',
    description: 'Enforces a strict 24-hour SLA watchdog for refund transactions over $1,000, calling Stripe and updating the ledger upon sign-off.',
    nodeCount: 6,
    complexity: 'Enterprise',
    requiredIntegrations: ['Stripe Connector', 'SLA Watchdog', 'HITL Approval'],
    nodesPreview: ['Refund Event', 'Amount Condition', 'Finance Approval', 'Stripe Refund Call', 'Ledger Sync', 'Conclude'],
  },
  {
    id: 'tmpl-cs-churn',
    name: 'Customer Health Score Churn Defense Protocol',
    category: 'cs',
    department: 'support',
    description: 'Fires when a customer health score drops below 40. Escalates to CSM, pauses automated billing surveys, and creates an urgent task.',
    nodeCount: 5,
    complexity: 'Intermediate',
    requiredIntegrations: ['Customer 360', 'Email / SendGrid', 'CRM Tasks'],
    nodesPreview: ['Health Score Drop', 'Health Check Rule', 'Alert Account Manager', 'Schedule Sync Call', 'Conclude'],
  },
  {
    id: 'tmpl-marketing-webinar',
    name: 'Webinar Attendee Follow-Up & Content Cadence',
    category: 'marketing',
    department: 'marketing',
    description: 'Triggers on webinar conclusion, segments attendees vs no-shows, applies a 2-day delay, and sends tailored slide decks.',
    nodeCount: 6,
    complexity: 'Intermediate',
    requiredIntegrations: ['Marketing Domain', 'SendGrid Adapter'],
    nodesPreview: ['Webinar End Event', 'Attendance Switch', 'Wait 48h', 'Send Recording Email', 'Tag Lead in CRM', 'End'],
  },
  {
    id: 'tmpl-security-incident',
    name: 'Security Incident Escalation & Quarantine Protocol',
    category: 'security',
    department: 'operations',
    description: 'Automates immediate API credential revocation, alerts CISO, and dispatches incident tickets to Jira on anomalous access.',
    nodeCount: 4,
    complexity: 'Enterprise',
    requiredIntegrations: ['Security Center', 'Audit Logger', 'Custom Webhook'],
    nodesPreview: ['Anomaly Detected', 'Revoke Tokens', 'Alert Security Ops', 'Lock Tenant User'],
  },
];

interface WorkflowTemplatesLibraryProps {
  onInstantiateTemplate: (workflowId: string) => void;
}

export const WorkflowTemplatesLibrary: React.FC<WorkflowTemplatesLibraryProps> = ({
  onInstantiateTemplate,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [isInstantiating, setIsInstantiating] = useState<string | null>(null);

  const filteredTemplates = CURATED_TEMPLATES.filter(
    (t) => selectedCategory === 'ALL' || t.category === selectedCategory,
  );

  const handleUseTemplate = async (template: TemplateCard) => {
    setIsInstantiating(template.id);
    try {
      const created = await workflowApi.createWorkflow({
        name: template.name,
        description: template.description,
        department: template.department,
        category: 'general',
        tags: [template.category, 'template'],
      });
      onInstantiateTemplate(created.id);
    } catch (err: any) {
      alert(`Failed to instantiate template: ${err.message}`);
    } finally {
      setIsInstantiating(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-900 border border-slate-800 p-6 rounded-2xl">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-amber-400" />
            Enterprise Workflow Template Library
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Jumpstart your automation initiatives with battle-tested enterprise blueprints for Sales, Finance, Marketing, Customer Success, and Security.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {['ALL', 'sales', 'finance', 'cs', 'marketing', 'security'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all ${
                selectedCategory === cat
                  ? 'bg-brand-600 text-white shadow-md shadow-brand-600/30'
                  : 'bg-surface-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {cat === 'cs' ? 'Customer Success' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredTemplates.map((template) => (
          <div
            key={template.id}
            className="bg-surface-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 flex flex-col justify-between transition-all group shadow-sm hover:shadow-xl"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded-full text-[10px] uppercase font-bold tracking-wider bg-brand-500/10 text-brand-400 border border-brand-500/20">
                  {template.department}
                </span>
                <span className="text-[10px] text-slate-500 font-medium">
                  {template.complexity} • {template.nodeCount} nodes
                </span>
              </div>

              <div>
                <h3 className="text-sm font-bold text-white group-hover:text-brand-300 transition-colors">
                  {template.name}
                </h3>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed line-clamp-3">
                  {template.description}
                </p>
              </div>

              {/* Node Sequence Preview */}
              <div className="pt-2 border-t border-slate-800/80">
                <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1.5">
                  Pipeline Steps
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {template.nodesPreview.map((step, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded bg-surface-950 border border-slate-800 text-[10px] text-slate-300 font-mono"
                    >
                      {step}
                    </span>
                  ))}
                </div>
              </div>

              {/* Required Integrations */}
              <div className="pt-2">
                <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">
                  Required Adapters
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {template.requiredIntegrations.map((integ, idx) => (
                    <span
                      key={idx}
                      className="text-[10px] text-amber-400/90 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20"
                    >
                      {integ}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-5 mt-4 border-t border-slate-800/80">
              <button
                onClick={() => handleUseTemplate(template)}
                disabled={isInstantiating === template.id}
                className="w-full py-2.5 px-4 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-brand-600/20 transition-all"
              >
                {isInstantiating === template.id ? (
                  <span>Instantiating...</span>
                ) : (
                  <>
                    <span>Instantiate & Open Designer</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

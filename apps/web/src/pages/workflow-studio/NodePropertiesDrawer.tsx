// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW STUDIO NODE PROPERTIES DRAWER
// Contextual configuration inspector for the selected workflow node.
// ==============================================================================

import React, { useState, useEffect } from 'react';
import {
  X,
  Settings,
  Shield,
  Clock,
  RotateCcw,
  CheckCircle2,
  Trash2,
  AlertCircle,
  FileCode,
  Zap,
} from 'lucide-react';
import { IWorkflowNode } from '../../api/workflow.api';

interface NodePropertiesDrawerProps {
  node: IWorkflowNode | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateNode: (updatedNode: IWorkflowNode) => void;
  onDeleteNode: (nodeKey: string) => void;
  isReadOnly?: boolean;
}

export const NodePropertiesDrawer: React.FC<NodePropertiesDrawerProps> = ({
  node,
  isOpen,
  onClose,
  onUpdateNode,
  onDeleteNode,
  isReadOnly = false,
}) => {
  const [activeTab, setActiveTab] = useState<'config' | 'retry' | 'security' | 'json'>('config');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [config, setConfig] = useState<Record<string, any>>({});
  const [timeoutSeconds, setTimeoutSeconds] = useState(300);
  const [maxRetries, setMaxRetries] = useState(3);
  const [backoffStrategy, setBackoffStrategy] = useState<'EXPONENTIAL' | 'FIXED'>('EXPONENTIAL');
  const [backoffMs, setBackoffMs] = useState(1000);
  const [requiresApproval, setRequiresApproval] = useState(false);
  const [jsonText, setJsonText] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);

  useEffect(() => {
    if (node) {
      setName(node.name || '');
      setDescription(node.description || '');
      setConfig(node.config || {});
      setTimeoutSeconds(node.timeoutSeconds || 300);
      setMaxRetries(node.retryPolicy?.maxRetries ?? 3);
      setBackoffStrategy(node.retryPolicy?.backoffStrategy ?? 'EXPONENTIAL');
      setBackoffMs(node.retryPolicy?.backoffMs ?? 1000);
      setRequiresApproval(node.requiresApproval ?? false);
      setJsonText(JSON.stringify(node.config || {}, null, 2));
      setJsonError(null);
    }
  }, [node]);

  if (!isOpen || !node) return null;

  const handleSave = () => {
    let parsedConfig = config;
    if (activeTab === 'json') {
      try {
        parsedConfig = JSON.parse(jsonText);
      } catch (err: any) {
        setJsonError(`Invalid JSON syntax: ${err.message}`);
        return;
      }
    }

    const updated: IWorkflowNode = {
      ...node,
      name,
      description,
      config: parsedConfig,
      timeoutSeconds: Number(timeoutSeconds),
      requiresApproval,
      retryPolicy: {
        maxRetries: Number(maxRetries),
        backoffMs: Number(backoffMs),
        backoffStrategy,
      },
    };

    onUpdateNode(updated);
  };

  const handleConfigChange = (key: string, value: any) => {
    const updated = { ...config, [key]: value };
    setConfig(updated);
    setJsonText(JSON.stringify(updated, null, 2));
  };

  return (
    <div className="fixed inset-y-0 right-0 z-40 w-96 bg-surface-900 border-l border-slate-800 shadow-2xl flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-brand-500/10 border border-brand-500/20 flex items-center justify-center text-brand-400 font-bold text-xs uppercase">
            {node.type.substring(0, 3)}
          </div>
          <div>
            <h3 className="text-sm font-bold text-white truncate max-w-[200px]">{node.name}</h3>
            <span className="text-[10px] text-slate-400 font-mono">key: {node.nodeKey}</span>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-slate-500 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-800 bg-surface-950 text-xs">
        <button
          onClick={() => setActiveTab('config')}
          className={`flex-1 py-2.5 font-medium border-b-2 text-center transition-colors ${
            activeTab === 'config'
              ? 'border-brand-500 text-brand-400 bg-surface-900'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Config
        </button>
        <button
          onClick={() => setActiveTab('retry')}
          className={`flex-1 py-2.5 font-medium border-b-2 text-center transition-colors ${
            activeTab === 'retry'
              ? 'border-brand-500 text-brand-400 bg-surface-900'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Retries
        </button>
        <button
          onClick={() => setActiveTab('security')}
          className={`flex-1 py-2.5 font-medium border-b-2 text-center transition-colors ${
            activeTab === 'security'
              ? 'border-brand-500 text-brand-400 bg-surface-900'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Security
        </button>
        <button
          onClick={() => setActiveTab('json')}
          className={`flex-1 py-2.5 font-medium border-b-2 text-center transition-colors ${
            activeTab === 'json'
              ? 'border-brand-500 text-brand-400 bg-surface-900'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          JSON
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        {/* Name & Description */}
        <div>
          <label className="block text-slate-400 font-semibold mb-1">Step Display Name</label>
          <input
            type="text"
            disabled={isReadOnly}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 bg-surface-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-brand-500"
          />
        </div>

        <div>
          <label className="block text-slate-400 font-semibold mb-1">Step Description</label>
          <textarea
            rows={2}
            disabled={isReadOnly}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Operational notes for team members..."
            className="w-full px-3 py-2 bg-surface-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-brand-500"
          />
        </div>

        {/* Tab 1: Config */}
        {activeTab === 'config' && (
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              {node.type.toUpperCase()} Specific Settings
            </span>

            {node.type.toLowerCase().includes('trigger') && (
              <>
                <div>
                  <label className="block text-slate-400 mb-1">Trigger Event Pattern / Cron</label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    placeholder="e.g., 0 8 * * 1-5 or lead.created"
                    value={config.triggerEvent || config.cronExpression || ''}
                    onChange={(e) => handleConfigChange('triggerEvent', e.target.value)}
                    className="w-full px-3 py-2 bg-surface-950 border border-slate-800 rounded-lg text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Debounce Window (seconds)</label>
                  <input
                    type="number"
                    disabled={isReadOnly}
                    value={config.debounceSeconds || 0}
                    onChange={(e) => handleConfigChange('debounceSeconds', Number(e.target.value))}
                    className="w-full px-3 py-2 bg-surface-950 border border-slate-800 rounded-lg text-white"
                  />
                </div>
              </>
            )}

            {node.type.toLowerCase().includes('action') && (
              <>
                <div>
                  <label className="block text-slate-400 mb-1">Action Domain / Adapter</label>
                  <select
                    disabled={isReadOnly}
                    value={config.adapter || 'crm'}
                    onChange={(e) => handleConfigChange('adapter', e.target.value)}
                    className="w-full px-3 py-2 bg-surface-950 border border-slate-800 rounded-lg text-white"
                  >
                    <option value="crm">CRM Domain Adapter</option>
                    <option value="sales">Sales Domain Adapter</option>
                    <option value="finance">Finance / Stripe Adapter</option>
                    <option value="marketing">Marketing Adapter</option>
                    <option value="support">Support Ticket Adapter</option>
                    <option value="custom_api">Custom REST / HTTP Adapter</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Action Type / Method</label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    placeholder="e.g., score_lead or create_invoice"
                    value={config.actionType || ''}
                    onChange={(e) => handleConfigChange('actionType', e.target.value)}
                    className="w-full px-3 py-2 bg-surface-950 border border-slate-800 rounded-lg text-white"
                  />
                </div>
              </>
            )}

            {node.type.toLowerCase().includes('condition') && (
              <>
                <div>
                  <label className="block text-slate-400 mb-1">Evaluation Expression / AST Rule</label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    placeholder="e.g., context.leadScore >= 80"
                    value={config.expression || ''}
                    onChange={(e) => handleConfigChange('expression', e.target.value)}
                    className="w-full px-3 py-2 bg-surface-950 border border-slate-800 rounded-lg text-white font-mono text-[11px]"
                  />
                </div>
                <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[11px]">
                  💡 Output ports route to True and False branches automatically.
                </div>
              </>
            )}

            {node.type.toLowerCase().includes('delay') && (
              <div>
                <label className="block text-slate-400 mb-1">Delay Duration (seconds)</label>
                <input
                  type="number"
                  disabled={isReadOnly}
                  value={config.durationSeconds || 3600}
                  onChange={(e) => handleConfigChange('durationSeconds', Number(e.target.value))}
                  className="w-full px-3 py-2 bg-surface-950 border border-slate-800 rounded-lg text-white"
                />
              </div>
            )}

            {node.type.toLowerCase().includes('approval') && (
              <>
                <div>
                  <label className="block text-slate-400 mb-1">Consensus Policy</label>
                  <select
                    disabled={isReadOnly}
                    value={config.consensusPolicy || 'ALL_APPROVE'}
                    onChange={(e) => handleConfigChange('consensusPolicy', e.target.value)}
                    className="w-full px-3 py-2 bg-surface-950 border border-slate-800 rounded-lg text-white"
                  >
                    <option value="ALL_APPROVE">All Assigned Must Approve</option>
                    <option value="ANY_APPROVE">Any Approver Resolves</option>
                    <option value="MAJORITY_APPROVE">Majority Consensus</option>
                    <option value="FIRST_RESPONSE">First Response Decides</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">SLA Deadline (Hours)</label>
                  <input
                    type="number"
                    disabled={isReadOnly}
                    value={config.slaHours || 24}
                    onChange={(e) => handleConfigChange('slaHours', Number(e.target.value))}
                    className="w-full px-3 py-2 bg-surface-950 border border-slate-800 rounded-lg text-white"
                  />
                </div>
              </>
            )}
          </div>
        )}

        {/* Tab 2: Retries */}
        {activeTab === 'retry' && (
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <div>
              <label className="block text-slate-400 mb-1">Max Retry Attempts</label>
              <input
                type="number"
                disabled={isReadOnly}
                value={maxRetries}
                onChange={(e) => setMaxRetries(Number(e.target.value))}
                className="w-full px-3 py-2 bg-surface-950 border border-slate-800 rounded-lg text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Backoff Strategy</label>
              <select
                disabled={isReadOnly}
                value={backoffStrategy}
                onChange={(e) => setBackoffStrategy(e.target.value as any)}
                className="w-full px-3 py-2 bg-surface-950 border border-slate-800 rounded-lg text-white"
              >
                <option value="EXPONENTIAL">Exponential Backoff (2^n * backoffMs)</option>
                <option value="FIXED">Fixed Interval</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Initial Backoff Interval (ms)</label>
              <input
                type="number"
                disabled={isReadOnly}
                value={backoffMs}
                onChange={(e) => setBackoffMs(Number(e.target.value))}
                className="w-full px-3 py-2 bg-surface-950 border border-slate-800 rounded-lg text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Step Timeout Ceiling (seconds)</label>
              <input
                type="number"
                disabled={isReadOnly}
                value={timeoutSeconds}
                onChange={(e) => setTimeoutSeconds(Number(e.target.value))}
                className="w-full px-3 py-2 bg-surface-950 border border-slate-800 rounded-lg text-white"
              />
            </div>
          </div>
        )}

        {/* Tab 3: Security */}
        {activeTab === 'security' && (
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                disabled={isReadOnly}
                checked={requiresApproval}
                onChange={(e) => setRequiresApproval(e.target.checked)}
                className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500"
              />
              <span className="text-white font-medium">Require Human Supervisor Clearance</span>
            </label>
            <p className="text-[11px] text-slate-500">
              When checked, this step automatically pauses workflow execution and logs an immutable audit event in Model 314 before dispatch.
            </p>
          </div>
        )}

        {/* Tab 4: JSON Editor */}
        {activeTab === 'json' && (
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <label className="block text-slate-400 font-semibold mb-1">Raw Node Configuration JSON</label>
            <textarea
              rows={10}
              disabled={isReadOnly}
              value={jsonText}
              onChange={(e) => {
                setJsonText(e.target.value);
                setJsonError(null);
              }}
              className="w-full font-mono text-[11px] px-3 py-2 bg-surface-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-brand-500"
            />
            {jsonError && <p className="text-rose-400 text-[11px]">{jsonError}</p>}
          </div>
        )}
      </div>

      {/* Footer Actions */}
      {!isReadOnly && (
        <div className="p-4 border-t border-slate-800 flex items-center justify-between bg-surface-950">
          <button
            onClick={() => onDeleteNode(node.nodeKey)}
            className="px-3 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Node</span>
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={handleSave}
              className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-brand-600/30 transition-all"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Apply Changes</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

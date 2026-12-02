// ==============================================================================
// FLOWREACH AI — ENTERPRISE AI WORKFLOW STUDIO PAGE
// Unified conversational prompt architect, requirements analysis, interactive
// clarification dialog, DAG synthesis preview, optimization & simulation dashboard.
// ==============================================================================

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Play,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  TrendingUp,
  Cpu,
  RefreshCw,
  Sliders,
  Send,
  Eye,
  Check,
  X,
  FileText,
  Clock,
  Layers,
  Wrench,
} from 'lucide-react';
import { workflowAiApi } from '../api/workflow-ai.api';

export const AiWorkflowStudioPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'prompt' | 'dag' | 'optimizations' | 'simulation' | 'diagnostics'>('prompt');
  const [promptText, setPromptText] = useState(
    'Whenever a new customer submits a quotation request, assign the request to a sales representative, notify the sales manager, wait for the representative to contact the customer, and escalate the request if no response is recorded within 24 hours.',
  );
  const [provider, setProvider] = useState('openai');
  const [isLoading, setIsLoading] = useState(false);
  const [session, setSession] = useState<any>(null);
  const [requirements, setRequirements] = useState<any>(null);
  const [clarifications, setClarifications] = useState<any[]>([]);
  const [synthesis, setSynthesis] = useState<any>(null);
  const [optimizations, setOptimizations] = useState<any[]>([]);
  const [simulationResult, setSimulationResult] = useState<any>(null);
  const [explanationQuestion, setExplanationQuestion] = useState('');
  const [explanationAnswer, setExplanationAnswer] = useState<any>(null);
  const [repairProposals, setRepairProposals] = useState<any[]>([]);
  const [activeExecutionId, setActiveExecutionId] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  // Clarification custom input state
  const [clarificationAnswers, setClarificationAnswers] = useState<Record<string, string>>({});

  const handleGenerateWorkflow = async () => {
    setIsLoading(true);
    setStatusMessage('Analyzing natural language instructions and extracting requirements...');
    try {
      const data = await workflowAiApi.createSession({
        initialPrompt: promptText,
        provider,
        title: promptText.slice(0, 45) + '...',
      });
      setSession(data.session);
      setRequirements(data.requirements);
      if (data.analysis?.clarificationQuestions?.length > 0) {
        setClarifications(data.analysis.clarificationQuestions);
        setStatusMessage('Clarification required to finalize requirements.');
      } else if (data.synthesis) {
        setSynthesis(data.synthesis);
        setStatusMessage('Workflow synthesized successfully with deterministic validation.');
        setActiveTab('dag');
      }
    } catch (err: any) {
      setStatusMessage(`Error generating workflow: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnswerClarification = async (questionId: string, answer: string) => {
    if (!session) return;
    setIsLoading(true);
    try {
      await workflowAiApi.answerClarification(session.id, questionId, { answer });
      // Refresh session
      const updated = await workflowAiApi.getSession(session.id);
      setSession(updated);
      setClarifications(updated.clarifications?.filter((c: any) => !c.isAnswered) || []);

      if (!updated.clarifications?.some((c: any) => !c.isAnswered)) {
        setStatusMessage('All clarifications answered! Synthesizing workflow DAG...');
        const synth = await workflowAiApi.synthesizeWorkflow(session.id, {
          workflowName: updated.title,
        });
        setSynthesis(synth);
        setActiveTab('dag');
      }
    } catch (err: any) {
      setStatusMessage(`Error submitting answer: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplySynthesis = async () => {
    if (!session || !synthesis) return;
    setIsLoading(true);
    try {
      const applied = await workflowAiApi.applySynthesis(session.id, synthesis.id);
      setStatusMessage(`Synthesis successfully saved into workflow draft version ${applied.version.version}!`);
    } catch (err: any) {
      setStatusMessage(`Failed to apply synthesis: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRunSimulation = async () => {
    if (!session?.workflowId) {
      setStatusMessage('Workflow draft must be applied before running dry-run simulation.');
      return;
    }
    setIsLoading(true);
    setStatusMessage('Executing sandboxed DAG simulation...');
    try {
      const res = await workflowAiApi.simulateWorkflow(session.workflowId, {
        scenarioName: 'Dry-Run Quotation Simulation',
        inputPayload: { amount: 1500, contactStatus: 'CONTACTED' },
      });
      setSimulationResult(res);
      setStatusMessage('Simulation completed successfully!');
    } catch (err: any) {
      setStatusMessage(`Simulation failed: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateOptimizations = async () => {
    if (!session?.workflowId) {
      setStatusMessage('Workflow draft must be applied before generating optimizations.');
      return;
    }
    setIsLoading(true);
    try {
      const opts = await workflowAiApi.generateOptimizations(session.workflowId, {});
      setOptimizations(opts);
      setStatusMessage(`Generated ${opts.length} optimization proposals.`);
    } catch (err: any) {
      setStatusMessage(`Failed to generate optimizations: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAskQuestion = async () => {
    if (!session?.workflowId || !explanationQuestion.trim()) return;
    setIsLoading(true);
    try {
      const res = await workflowAiApi.explainWorkflow(session.workflowId, {
        question: explanationQuestion,
      });
      setExplanationAnswer(res);
    } catch (err: any) {
      setStatusMessage(`Explanation error: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDiagnoseExecution = async () => {
    if (!activeExecutionId.trim()) return;
    setIsLoading(true);
    try {
      const res = await workflowAiApi.diagnoseExecution(activeExecutionId, {});
      setRepairProposals([res]);
      setStatusMessage('Execution diagnosed and repair proposal synthesized.');
    } catch (err: any) {
      setStatusMessage(`Diagnosis error: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 font-sans">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-indigo-600 rounded-lg shadow-lg shadow-indigo-500/20">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white">AI Workflow Intelligence Studio</h1>
              <p className="text-sm text-slate-400">Natural-Language Synthesis, Deterministic DAG Optimization & Sandboxed Simulation</p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-slate-200 text-sm rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500"
          >
            <option value="openai">OpenAI (GPT-4o-mini)</option>
            <option value="gemini">Google Gemini (1.5 Flash)</option>
            <option value="anthropic">Anthropic (Claude 3.5)</option>
            <option value="mock">Sandboxed Mock Engine</option>
          </select>
          <div className="px-3 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            Phase 21 Certified
          </div>
        </div>
      </div>

      {/* Status Bar */}
      {statusMessage && (
        <div className="mt-4 p-3 bg-slate-900 border border-indigo-500/30 rounded-lg flex items-center justify-between text-sm text-indigo-300">
          <div className="flex items-center space-x-2">
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span>{statusMessage}</span>
          </div>
          <button onClick={() => setStatusMessage('')} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Tabs */}
      <div className="mt-6 border-b border-slate-800">
        <nav className="flex space-x-6">
          <button
            onClick={() => setActiveTab('prompt')}
            className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'prompt' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            1. Business Intent & Clarifications
          </button>
          <button
            onClick={() => setActiveTab('dag')}
            className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'dag' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            2. Synthesized DAG Preview
          </button>
          <button
            onClick={() => setActiveTab('optimizations')}
            className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'optimizations' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            3. Optimization Recommendations
          </button>
          <button
            onClick={() => setActiveTab('simulation')}
            className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'simulation' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            4. Sandboxed Simulation & SLA
          </button>
          <button
            onClick={() => setActiveTab('diagnostics')}
            className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'diagnostics' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            5. Explainer & Failure Repairs
          </button>
        </nav>
      </div>

      {/* Tab 1: Natural Language Prompt & Clarifications */}
      {activeTab === 'prompt' && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Input Prompt */}
          <div className="lg:col-span-7 space-y-4">
            <div className="p-5 bg-slate-900 border border-slate-800 rounded-xl">
              <h2 className="text-base font-semibold text-white mb-2 flex items-center space-x-2">
                <FileText className="w-5 h-5 text-indigo-400" />
                <span>Describe Your Business Process in Natural Language</span>
              </h2>
              <textarea
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                rows={5}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm leading-relaxed"
                placeholder="e.g. When a high-value customer signs up, send an SMS welcome..."
              />
              <div className="mt-4 flex items-center justify-between">
                <span className="text-xs text-slate-400">Strictly sanitized against adversarial prompt injections.</span>
                <button
                  onClick={handleGenerateWorkflow}
                  disabled={isLoading || !promptText.trim()}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm rounded-lg flex items-center space-x-2 disabled:opacity-50 transition-colors shadow-lg shadow-indigo-600/20"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{isLoading ? 'Synthesizing...' : 'Synthesize Workflow'}</span>
                </button>
              </div>
            </div>

            {/* Clarification Section */}
            {clarifications.length > 0 && (
              <div className="p-5 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-4">
                <div className="flex items-center space-x-2 text-amber-400 font-semibold text-sm">
                  <AlertTriangle className="w-5 h-5" />
                  <span>Clarification Required Before Finalizing DAG</span>
                </div>
                <p className="text-xs text-slate-300">
                  The AI detected missing business boundaries. Please provide clarification to proceed:
                </p>
                {clarifications.map((q) => (
                  <div key={q.id || q.questionKey} className="p-4 bg-slate-900 border border-slate-800 rounded-lg space-y-3">
                    <p className="text-sm font-medium text-slate-100">{q.questionText}</p>
                    <div className="flex flex-wrap gap-2">
                      {q.options?.map((opt: string) => (
                        <button
                          key={opt}
                          onClick={() => handleAnswerClarification(q.id || q.questionKey, opt)}
                          className="px-3 py-1.5 bg-slate-800 hover:bg-indigo-600 text-xs rounded-md border border-slate-700 transition-colors"
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Extracted Intermediate Representation */}
          <div className="lg:col-span-5">
            <div className="p-5 bg-slate-900 border border-slate-800 rounded-xl space-y-4">
              <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider flex items-center space-x-2">
                <Layers className="w-4 h-4 text-indigo-400" />
                <span>Extracted Requirements Schema</span>
              </h3>
              {requirements ? (
                <div className="space-y-3 text-xs">
                  <div>
                    <span className="text-slate-400">Objective:</span>
                    <p className="text-white font-medium mt-0.5">{requirements.businessObjective}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Trigger:</span>
                    <p className="text-emerald-400 font-mono mt-0.5">{JSON.stringify(requirements.triggerDefinition)}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Actions Identified:</span>
                    <p className="text-slate-200 font-mono mt-0.5">
                      {requirements.actionsDefinition?.length || 0} Domain Actions
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400">Confidence Score:</span>
                    <span className="ml-2 px-2 py-0.5 bg-indigo-500/20 text-indigo-300 rounded font-bold">
                      {Math.round((requirements.confidenceScore || 0.9) * 100)}%
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500">Submit a business description to view extracted AST requirements.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Synthesized DAG Preview */}
      {activeTab === 'dag' && (
        <div className="mt-6 space-y-4">
          <div className="flex items-center justify-between p-4 bg-slate-900 border border-slate-800 rounded-xl">
            <div>
              <h2 className="text-base font-semibold text-white">Synthesized DAG Graph: {synthesis?.workflowName || 'Draft'}</h2>
              <p className="text-xs text-slate-400">
                Definition Hash: <span className="font-mono text-indigo-400">{synthesis?.definitionHash || 'N/A'}</span>
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <span className={`px-2.5 py-1 text-xs rounded-full font-semibold ${synthesis?.isValid ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                {synthesis?.isValid ? 'Deterministic Validation: PASS' : 'Validation Failed'}
              </span>
              <button
                onClick={handleApplySynthesis}
                disabled={isLoading || !synthesis?.isValid}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg flex items-center space-x-1.5 transition-colors shadow-lg shadow-emerald-600/20"
              >
                <Check className="w-4 h-4" />
                <span>Apply to Workflow Draft</span>
              </button>
            </div>
          </div>

          {/* Node Grid Visualization */}
          <div className="p-6 bg-slate-950 border border-slate-800 rounded-xl min-h-[400px]">
            <div className="flex items-center space-x-4 overflow-x-auto pb-6">
              {synthesis?.nodes?.map((node: any, idx: number) => (
                <React.Fragment key={node.nodeKey}>
                  <div className="flex-shrink-0 w-64 p-4 bg-slate-900 border border-slate-800 rounded-lg hover:border-indigo-500 transition-colors shadow-md">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">{node.nodeType}</span>
                      <span className="text-[10px] text-slate-500 font-mono">{node.nodeKey}</span>
                    </div>
                    <p className="text-sm font-medium text-white mb-1">{node.label}</p>
                    <p className="text-xs text-slate-400 line-clamp-2">{node.description}</p>
                    {node.domainAdapter && (
                      <div className="mt-3 text-[10px] bg-slate-800 px-2 py-1 rounded inline-block text-slate-300">
                        Adapter: {node.domainAdapter}
                      </div>
                    )}
                  </div>
                  {idx < synthesis.nodes.length - 1 && (
                    <div className="text-slate-600 font-bold text-lg flex-shrink-0">âž”</div>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Optimization Recommendations */}
      {activeTab === 'optimizations' && (
        <div className="mt-6 space-y-4">
          <div className="flex items-center justify-between p-4 bg-slate-900 border border-slate-800 rounded-xl">
            <div>
              <h2 className="text-base font-semibold text-white">AI Optimization Proposals</h2>
              <p className="text-xs text-slate-400">Non-destructive concurrency, parallelization, and SLA tuning recommendations</p>
            </div>
            <button
              onClick={handleGenerateOptimizations}
              disabled={isLoading}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg flex items-center space-x-1.5 transition-colors"
            >
              <TrendingUp className="w-4 h-4" />
              <span>Inspect Workflow</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {optimizations.length > 0 ? (
              optimizations.map((opt) => (
                <div key={opt.id} className="p-5 bg-slate-900 border border-slate-800 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="px-2.5 py-0.5 rounded text-xs font-bold bg-indigo-500/20 text-indigo-300">
                        {opt.optimizationType}
                      </span>
                      <h3 className="text-sm font-semibold text-white">{opt.title}</h3>
                    </div>
                    <span className="text-xs text-slate-400 font-mono">Confidence: {Math.round(opt.confidenceScore * 100)}%</span>
                  </div>
                  <p className="text-xs text-slate-300">{opt.reason}</p>
                  <div className="p-3 bg-slate-950 rounded border border-slate-800 text-xs flex justify-between items-center">
                    <div>
                      <span className="text-emerald-400 font-medium">Expected Benefit: </span>
                      <span className="text-slate-300">{opt.expectedBenefit}</span>
                    </div>
                    <button
                      onClick={() => workflowAiApi.applyOptimization(opt.workflowId, opt.id)}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-semibold transition-colors"
                    >
                      Authorize & Apply
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500 p-6 text-center">No optimization proposals generated yet. Click 'Inspect Workflow' to analyze.</p>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Sandboxed Simulation */}
      {activeTab === 'simulation' && (
        <div className="mt-6 space-y-4">
          <div className="flex items-center justify-between p-4 bg-slate-900 border border-slate-800 rounded-xl">
            <div>
              <h2 className="text-base font-semibold text-white">Sandboxed Dry-Run Simulation</h2>
              <p className="text-xs text-slate-400">Virtual-time step evaluation, branch path tracing & SLA breach prediction</p>
            </div>
            <button
              onClick={handleRunSimulation}
              disabled={isLoading}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg flex items-center space-x-1.5 transition-colors"
            >
              <Play className="w-4 h-4" />
              <span>Execute Dry-Run</span>
            </button>
          </div>

          {simulationResult && (
            <div className="p-5 bg-slate-900 border border-slate-800 rounded-xl space-y-4">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="p-4 bg-slate-950 rounded-lg border border-slate-800">
                  <span className="text-xs text-slate-400">Total Virtual Duration</span>
                  <p className="text-lg font-bold text-white mt-1">{(simulationResult.estimatedDurationMs / 1000).toFixed(1)}s</p>
                </div>
                <div className="p-4 bg-slate-950 rounded-lg border border-slate-800">
                  <span className="text-xs text-slate-400">SLA Breach Risk</span>
                  <p className="text-lg font-bold text-emerald-400 mt-1">{simulationResult.slaBreachRiskPct}%</p>
                </div>
                <div className="p-4 bg-slate-950 rounded-lg border border-slate-800">
                  <span className="text-xs text-slate-400">Identified Bottlenecks</span>
                  <p className="text-lg font-bold text-amber-400 mt-1">{simulationResult.identifiedBottlenecks?.length || 0} Steps</p>
                </div>
              </div>

              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Executed Simulation Trace:</h4>
              <div className="space-y-2">
                {simulationResult.simulatedPath?.map((step: any) => (
                  <div key={step.nodeKey} className="p-3 bg-slate-950 rounded border border-slate-800 flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-indigo-400 font-mono">{step.nodeKey}</span>
                      <span className="text-white">{step.label}</span>
                    </div>
                    <div className="flex items-center space-x-3 text-slate-400">
                      <span>{step.durationMs}ms</span>
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">{step.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 5: Explainer & Failure Repairs */}
      {activeTab === 'diagnostics' && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Workflow Explainer */}
          <div className="p-5 bg-slate-900 border border-slate-800 rounded-xl space-y-4">
            <h3 className="text-base font-semibold text-white flex items-center space-x-2">
              <HelpCircle className="w-5 h-5 text-indigo-400" />
              <span>Ask the AI Workflow Architect</span>
            </h3>
            <div className="flex space-x-2">
              <input
                type="text"
                value={explanationQuestion}
                onChange={(e) => setExplanationQuestion(e.target.value)}
                placeholder="e.g. What happens if the manager rejects the quote?"
                className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
              />
              <button
                onClick={handleAskQuestion}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold"
              >
                Ask
              </button>
            </div>
            {explanationAnswer && (
              <div className="p-4 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-300 whitespace-pre-wrap leading-relaxed">
                {explanationAnswer.answerText}
              </div>
            )}
          </div>

          {/* Failure Diagnostics & Repairs */}
          <div className="p-5 bg-slate-900 border border-slate-800 rounded-xl space-y-4">
            <h3 className="text-base font-semibold text-white flex items-center space-x-2">
              <Wrench className="w-5 h-5 text-amber-400" />
              <span>Failure Diagnosis & Repair Proposals</span>
            </h3>
            <div className="flex space-x-2">
              <input
                type="text"
                value={activeExecutionId}
                onChange={(e) => setActiveExecutionId(e.target.value)}
                placeholder="Enter failed Execution ID (UUID)"
                className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 font-mono"
              />
              <button
                onClick={handleDiagnoseExecution}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-semibold"
              >
                Diagnose
              </button>
            </div>
            {repairProposals.map((rep) => (
              <div key={rep.id} className="p-4 bg-slate-950 border border-slate-800 rounded-lg space-y-2 text-xs">
                <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-400 font-bold">{rep.errorCategory}</span>
                <p className="text-slate-300">{rep.rootCauseAnalysis}</p>
                <p className="text-emerald-400 font-medium">Correction: {rep.suggestedCorrection}</p>
                <button
                  onClick={() => workflowAiApi.applyRepairPatch(rep.id, { approved: true })}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-semibold"
                >
                  Authorize & Patch Draft
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

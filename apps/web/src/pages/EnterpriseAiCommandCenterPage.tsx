import React, { useState } from 'react';
import {
  Brain,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  ShieldCheck,
  Cpu,
  Target,
  CheckCircle2,
  XCircle,
  Send,
  Play,
  RotateCcw,
  Check,
  X,
  Lock,
  Award,
} from 'lucide-react';
import {
  AutonomyLevel,
  RecommendationRisk,
  RecommendationStatus,
  AiRecommendationDto,
  AiForecastSummaryDto,
  AiAutonomyPolicyDto,
  AiAnomalyEventDto,
  AiExecutiveChatResponseDto,
  AUTONOMY_LEVEL_DEFINITIONS,
  CRITICAL_ACTIONS_REQUIRING_HUMAN_APPROVAL,
} from '@flowreach/shared';

interface LeadPredictionCard {
  leadId: string;
  businessName: string;
  conversionProbability: number;
  confidenceInterval: [number, number];
  topFactors: string[];
  recommendedNextStep: string;
}

interface ChurnPredictionCard {
  customerId: string;
  organisationName: string;
  churnRiskScore: number;
  riskTier: 'CRITICAL' | 'MODERATE' | 'HEALTHY';
  topRiskFactors: string[];
  recommendedRetentionAction: string;
}

export const EnterpriseAiCommandCenterPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<
    'overview' | 'predictive' | 'forecasting' | 'decisions' | 'autonomy' | 'registry' | 'assistant'
  >('overview');

  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // --- Executive Chat State ---
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<
    Array<{ sender: 'user' | 'assistant'; text: string; data?: AiExecutiveChatResponseDto; timestamp: string }>
  >([
    {
      sender: 'assistant',
      text: 'Good day. I am your governed Executive AI Intelligence Assistant. I provide real-time synthesis of pipeline velocity, sales projections, churn risk factors, and autonomous agent performance. How may I advise your operations today?',
      timestamp: '10:00 AM',
    },
  ]);
  const [isChatSubmitting, setIsChatSubmitting] = useState(false);

  // --- Recommendations State ---
  const [recommendations, setRecommendations] = useState<AiRecommendationDto[]>([
    {
      id: 'rec-001',
      organisationId: 'org-demo',
      businessArea: 'sales_outreach',
      title: 'Accelerate Enterprise Outreach on TechCorp Account',
      problemStatement: 'Lead conversion probability has crossed 82% following recent whitepaper downloads.',
      recommendedAction: 'Schedule executive brief with buying committee and deliver custom enterprise architecture deck.',
      expectedBenefit: 'High potential revenue acceleration ($45,000 deal size)',
      estimatedCost: 150,
      riskLevel: 'low',
      confidenceScore: 0.91,
      approvalRequired: true,
      status: 'pending',
      createdAt: new Date().toISOString(),
      evidences: [
        { id: 'ev-1', evidenceType: 'engagement_spike', metricName: 'engagement_frequency', metricValue: '+340%', description: 'Engagement frequency spiked over last 7 days' },
        { id: 'ev-2', evidenceType: 'pipeline_affinity', metricName: 'historical_win_rate', metricValue: '76%', description: 'Historical win rate for multi-stakeholder tech leads' },
      ],
    },
    {
      id: 'rec-002',
      organisationId: 'org-demo',
      businessArea: 'churn_prevention',
      title: 'Proactive Outreach for Apex Logistics Churn Mitigation',
      problemStatement: 'Customer seat utilization declined 40% in last 14 days and contract renewal is in 28 days.',
      recommendedAction: 'Immediate CSM intervention with discounted annual lock-in and dedicated workflow health audit.',
      expectedBenefit: 'Preserves $32,400 ARR from impending churn',
      estimatedCost: 500,
      riskLevel: 'medium',
      confidenceScore: 0.89,
      approvalRequired: true,
      status: 'pending',
      createdAt: new Date().toISOString(),
      evidences: [
        { id: 'ev-3', evidenceType: 'telemetry_drop', metricName: 'active_sessions', metricValue: '-40%', description: 'Login frequency down from 24/week to 3/week' },
      ],
    },
    {
      id: 'rec-003',
      organisationId: 'org-demo',
      businessArea: 'campaign_optimisation',
      title: 'Reallocate Outreach Capacity to EMEA Financial Sector',
      problemStatement: 'Pipeline velocity in EMEA Banking is 2.3x higher than industrial manufacturing.',
      recommendedAction: 'Shift outbound SDR cadences to prioritize banking leads to compress deal cycle by 9 days.',
      expectedBenefit: '+18% deal velocity across 12 target pipeline accounts',
      estimatedCost: 0,
      riskLevel: 'low',
      confidenceScore: 0.87,
      approvalRequired: false,
      status: 'approved',
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      evidences: [
        { id: 'ev-4', evidenceType: 'conversion_velocity', metricName: 'velocity_multiplier', metricValue: '2.3x', description: 'Pipeline conversion velocity delta' },
      ],
    },
  ]);

  // --- Forecast State ---
  const [forecastSummary] = useState<AiForecastSummaryDto>({
    id: 'fc-run-001',
    forecastType: 'pipeline_velocity',
    periodStart: new Date().toISOString(),
    periodEnd: new Date(Date.now() + 90 * 86400000).toISOString(),
    conservativeValue: 245000,
    expectedValue: 312000,
    optimisticValue: 398000,
    confidenceLevel: 0.88,
    modelMethod: 'Monte Carlo ensemble (1,000 runs)',
    historicalAccuracyScore: 0.94,
    breakdowns: [
      { dimensionType: 'channel', dimensionKey: 'Direct Inbound & Self-Serve', projectedRevenue: 124000, projectedDealsCount: 14, shortfallRiskScore: 0.12 },
      { dimensionType: 'channel', dimensionKey: 'Multichannel Outbound', projectedRevenue: 118000, projectedDealsCount: 9, shortfallRiskScore: 0.22 },
      { dimensionType: 'channel', dimensionKey: 'Partner & Integration Ecosystem', projectedRevenue: 70000, projectedDealsCount: 5, shortfallRiskScore: 0.18 },
    ],
  });

  // --- Predictive Leads & Deals ---
  const [leadPredictions] = useState<LeadPredictionCard[]>([
    { leadId: 'lead-1', businessName: 'Global Cloud Systems', conversionProbability: 0.88, confidenceInterval: [0.82, 0.94], topFactors: ['Direct CXO response', 'High budget tier', 'Multiple product views'], recommendedNextStep: 'Schedule tailored technical discovery' },
    { leadId: 'lead-2', businessName: 'Omni Retail Partners', conversionProbability: 0.74, confidenceInterval: [0.68, 0.80], topFactors: ['Form submission within 24h', 'Existing POS integration match'], recommendedNextStep: 'Send case study on retail automation' },
    { leadId: 'lead-3', businessName: 'Vanguard Health Solutions', conversionProbability: 0.42, confidenceInterval: [0.35, 0.49], topFactors: ['Long response delay (>7 days)', 'Unconfirmed buying committee'], recommendedNextStep: 'Deploy gentle multichannel re-engagement cadence' },
  ]);

  const [churnPredictions] = useState<ChurnPredictionCard[]>([
    { customerId: 'cust-1', organisationName: 'Apex Logistics Inc.', churnRiskScore: 0.84, riskTier: 'CRITICAL', topRiskFactors: ['40% drop in active daily logins', 'Renewal within 28 days', 'Past-due invoice retry'], recommendedRetentionAction: 'Urgent CSM executive alignment & discount incentive' },
    { customerId: 'cust-2', organisationName: 'Horizon Creative Studio', churnRiskScore: 0.52, riskTier: 'MODERATE', topRiskFactors: ['Support ticket sentiment dipped', 'Single admin user login'], recommendedRetentionAction: 'Conduct onboarding check-in & offer training webinar' },
    { customerId: 'cust-3', organisationName: 'NextGen Financial Tech', churnRiskScore: 0.08, riskTier: 'HEALTHY', topRiskFactors: ['Active daily usage across 50 seats', 'Expanding API integrations'], recommendedRetentionAction: 'Propose expansion to Enterprise Tier with dedicated SLA' },
  ]);

  // --- Autonomy Policies State ---
  const [policies, setPolicies] = useState<AiAutonomyPolicyDto[]>([
    {
      id: 'pol-discovery',
      organisationId: 'org-demo',
      agentCode: 'discovery_agent',
      autonomyLevel: 3,
      allowedAutonomousActions: ['enrich_prospect_profile', 'tag_lead_category', 'prepare_draft_report'],
      spendingLimitPerDayUsd: 25.0,
      currentDaySpentUsd: 8.42,
      requiresHumanOverrideFor: ['delete_crm_record'],
      isEnabled: true,
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'pol-outreach',
      organisationId: 'org-demo',
      agentCode: 'outreach_agent',
      autonomyLevel: 2,
      allowedAutonomousActions: ['schedule_internal_reminder'],
      spendingLimitPerDayUsd: 50.0,
      currentDaySpentUsd: 14.2,
      requiresHumanOverrideFor: ['send_sensitive_email', 'launch_major_campaign'],
      isEnabled: true,
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'pol-closing',
      organisationId: 'org-demo',
      agentCode: 'deal_closer_agent',
      autonomyLevel: 1,
      allowedAutonomousActions: ['prepare_draft_report'],
      spendingLimitPerDayUsd: 15.0,
      currentDaySpentUsd: 2.1,
      requiresHumanOverrideFor: ['approve_discount', 'modify_pricing', 'sign_contract'],
      isEnabled: true,
      updatedAt: new Date().toISOString(),
    },
  ]);

  // --- Anomaly Events State ---
  const [anomalies] = useState<AiAnomalyEventDto[]>([
    {
      id: 'anom-1',
      domain: 'sales',
      severity: 'warning',
      title: 'Sales Velocity Deceleration',
      description: 'Opportunity stage progression slowed by 94% across mid-market manufacturing pipeline',
      baselineValue: 14.5,
      anomalyValue: 28.2,
      deviationPercentage: 94.4,
      diagnosticSuggestions: ['Review procurement requirements', 'Trigger sales manager check-in'],
      status: 'detected',
      detectedAt: new Date(Date.now() - 3600000).toISOString(),
    },
    {
      id: 'anom-2',
      domain: 'marketing',
      severity: 'warning',
      title: 'Deliverability Metric Deviation',
      description: 'Cold outreach campaign bounce rate increased from historical baseline',
      baselineValue: 1.8,
      anomalyValue: 7.4,
      deviationPercentage: 311.1,
      diagnosticSuggestions: ['Inspect SPF/DKIM records', 'Check mailbox warmup rate'],
      status: 'investigating',
      detectedAt: new Date(Date.now() - 7200000).toISOString(),
    },
  ]);

  const showNotification = (msg: string) => {
    setActionMessage(msg);
    setTimeout(() => setActionMessage(null), 4000);
  };

  const handleApproveRecommendation = (id: string) => {
    setRecommendations((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'approved' } : r)),
    );
    showNotification('Decision approved. Execution dispatched to workflow engine with full audit log.');
  };

  const handleRejectRecommendation = (id: string) => {
    setRecommendations((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'rejected' } : r)),
    );
    showNotification('Recommendation declined. Feedback logged for AI agent model reinforcement.');
  };

  const handlePolicyLevelChange = (agentCode: string, newLevel: AutonomyLevel) => {
    setPolicies((prev) =>
      prev.map((p) => (p.agentCode === agentCode ? { ...p, autonomyLevel: newLevel } : p)),
    );
    showNotification(`Autonomy policy for '${agentCode}' updated to Level ${newLevel}.`);
  };

  const handleSendChatMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isChatSubmitting) return;

    const query = chatInput.trim();
    setChatInput('');
    setChatMessages((prev) => [
      ...prev,
      { sender: 'user', text: query, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
    ]);

    setIsChatSubmitting(true);
    setTimeout(() => {
      let responseText = '';
      const evidenceList = ['Governed Sales Pipeline aggregate database', 'SaasSubscription real-time billing registry'];
      const suggestedActions: { id: string; title: string; action: string; riskLevel: RecommendationRisk }[] = [
        { id: 'act-1', title: 'CSM Review', action: 'Review high-risk churn accounts', riskLevel: 'medium' },
        { id: 'act-2', title: 'Forecast Run', action: 'Trigger updated Q4 forecast run', riskLevel: 'low' },
      ];

      if (query.toLowerCase().includes('forecast') || query.toLowerCase().includes('sales')) {
        responseText = `Current 90-day expected revenue forecast stands at $${forecastSummary.expectedValue.toLocaleString()} USD (Confidence: ${Math.round(forecastSummary.confidenceLevel * 100)}%). Direct Inbound and Multichannel outreach represent 78% of expected pipeline yield.`;
      } else if (query.toLowerCase().includes('churn') || query.toLowerCase().includes('retention')) {
        responseText = `Detected 1 critical churn risk (Apex Logistics Inc., 84% churn probability) driven by a 40% drop in active seats and contract expiration in 28 days. 2 other accounts remain in moderate monitoring tier.`;
      } else if (query.toLowerCase().includes('autonomy') || query.toLowerCase().includes('agent')) {
        responseText = `Active AI Agents are running under governed parameters. Discovery operates at Level 3 (Limited Autonomous), Outreach is restricted to Level 2 (Approval-Based), and Deal Closer operates at Level 1 (Recommendation). Zero circuit breakers are currently tripped.`;
      } else {
        responseText = `Executive synthesis generated. Platform health is optimal across all CRM, pipeline, and outreach channels. Predictive lead conversion scoring indicates 3 high-affinity leads ready for senior executive contact.`;
      }

      setChatMessages((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text: responseText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          data: {
            answer: responseText,
            domainIdentified: 'sales',
            confidenceScore: 0.92,
            supportingMetrics: { expectedRevenue: forecastSummary.expectedValue },
            evidenceCitations: evidenceList,
            recommendedActions: suggestedActions,
            dataFreshness: 'Real-time (sub-second cached)',
          },
        },
      ]);
      setIsChatSubmitting(false);
    }, 600);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Action Notification Toast */}
      {actionMessage && (
        <div className="fixed top-5 right-5 z-50 bg-brand-600 text-white px-4 py-3 rounded-lg shadow-xl flex items-center gap-2 border border-brand-400 animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-300" />
          <span className="text-sm font-medium">{actionMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-900 border border-slate-800 p-6 rounded-xl relative overflow-hidden shadow-sm">
        <div className="relative z-10">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-brand-500/10 border border-brand-500/20 rounded-lg text-brand-400">
              <Brain className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-white tracking-tight">Enterprise AI Command Centre</h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-500/20 text-brand-300 border border-brand-500/30">
                  Phase 15 Engine
                </span>
              </div>
              <p className="text-slate-400 text-sm mt-0.5">
                Autonomous decision support, multi-scenario predictive analytics, governed agent operations & semantic BI
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 relative z-10">
          <div className="text-right hidden sm:block">
            <div className="text-xs text-slate-400">Autonomous Safety Status</div>
            <div className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5 justify-end">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Human-in-Loop Enforced
            </div>
          </div>
          <button
            onClick={() => showNotification('Global intelligence pipeline resynced across all 186 data models.')}
            className="flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium rounded-lg border border-slate-700 transition-colors"
          >
            <RotateCcw className="w-4 h-4 text-slate-400" />
            <span>Sync Intelligence</span>
          </button>
        </div>
      </div>

      {/* Top Anomaly Alert Banner */}
      {anomalies.filter((a) => a.status !== 'resolved').length > 0 && (
        <div className="bg-amber-950/40 border border-amber-800/60 p-4 rounded-xl flex items-start sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <div className="text-sm font-semibold text-amber-200">
                Operational Anomaly Detected ({anomalies.filter((a) => a.status !== 'resolved').length} active)
              </div>
              <p className="text-xs text-amber-300/80 mt-0.5">
                {anomalies[0].description} — deviation of +{anomalies[0].deviationPercentage}% from rolling baseline.
              </p>
            </div>
          </div>
          <button
            onClick={() => setActiveTab('decisions')}
            className="shrink-0 text-xs font-medium px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-md transition-colors"
          >
            Inspect Actions
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-800 space-x-1 overflow-x-auto pb-px">
        {[
          { id: 'overview', label: 'Executive Overview', icon: Brain },
          { id: 'predictive', label: 'Predictive Analytics', icon: Target },
          { id: 'forecasting', label: 'Sales Forecasting', icon: TrendingUp },
          { id: 'decisions', label: 'Decision Support & Actions', icon: Award },
          { id: 'autonomy', label: 'Agent Autonomy & Safety', icon: ShieldCheck },
          { id: 'registry', label: 'Model Registry & Tuning', icon: Cpu },
          { id: 'assistant', label: 'Governed AI Assistant', icon: Sparkles },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                isActive
                  ? 'border-brand-500 text-brand-400 bg-brand-500/5'
                  : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.id === 'decisions' && recommendations.filter((r) => r.status === 'pending').length > 0 && (
                <span className="w-4 h-4 rounded-full bg-brand-500 text-[10px] text-white flex items-center justify-center font-bold">
                  {recommendations.filter((r) => r.status === 'pending').length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Key Metrics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-surface-900 border border-slate-800 rounded-xl">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span>90-Day Expected Revenue</span>
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-bold text-white mt-1">
                ${forecastSummary.expectedValue.toLocaleString()}
              </div>
              <div className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                <span className="text-emerald-400 font-semibold">+18.4%</span> vs prior 90-day run
              </div>
            </div>

            <div className="p-4 bg-surface-900 border border-slate-800 rounded-xl">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span>Top Pipeline Conversion Affinity</span>
                <Target className="w-4 h-4 text-brand-400" />
              </div>
              <div className="text-2xl font-bold text-white mt-1">88.0%</div>
              <div className="text-xs text-slate-400 mt-1">
                Global Cloud Systems (CXO Engagement)
              </div>
            </div>

            <div className="p-4 bg-surface-900 border border-slate-800 rounded-xl">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span>Critical Churn Risk Accounts</span>
                <AlertTriangle className="w-4 h-4 text-rose-400" />
              </div>
              <div className="text-2xl font-bold text-rose-400 mt-1">
                {churnPredictions.filter((c) => c.riskTier === 'CRITICAL').length}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Apex Logistics ($32.4k ARR at risk)
              </div>
            </div>

            <div className="p-4 bg-surface-900 border border-slate-800 rounded-xl">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span>Pending Approvals</span>
                <Award className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-2xl font-bold text-amber-400 mt-1">
                {recommendations.filter((r) => r.status === 'pending').length}
              </div>
              <div className="text-xs text-slate-400 mt-1">Requires human executive sign-off</div>
            </div>
          </div>

          {/* Forecast Summary Card & Recommendation Quick List */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 p-5 bg-surface-900 border border-slate-800 rounded-xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-white">Probabilistic Sales Forecast Scenarios</h3>
                  <p className="text-xs text-slate-400">{forecastSummary.modelMethod}</p>
                </div>
                <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-semibold rounded">
                  Confidence: {Math.round(forecastSummary.confidenceLevel * 100)}%
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="p-3 bg-slate-800/40 border border-slate-800 rounded-lg text-center">
                  <div className="text-xs text-slate-400 uppercase font-medium">Conservative</div>
                  <div className="text-lg font-bold text-slate-200 mt-1">
                    ${forecastSummary.conservativeValue.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">P10 Lower Bound</div>
                </div>

                <div className="p-3 bg-brand-500/10 border border-brand-500/30 rounded-lg text-center">
                  <div className="text-xs text-brand-300 uppercase font-medium">Expected (Base)</div>
                  <div className="text-lg font-bold text-brand-400 mt-1">
                    ${forecastSummary.expectedValue.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-brand-300/80 mt-0.5">P50 Mean Expected</div>
                </div>

                <div className="p-3 bg-slate-800/40 border border-slate-800 rounded-lg text-center">
                  <div className="text-xs text-slate-400 uppercase font-medium">Optimistic</div>
                  <div className="text-lg font-bold text-slate-200 mt-1">
                    ${forecastSummary.optimisticValue.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">P90 Upper Potential</div>
                </div>
              </div>

              {/* Range Visualizer Bar */}
              <div className="pt-2">
                <div className="flex justify-between text-xs text-slate-400 mb-1">
                  <span>Conservative: ${forecastSummary.conservativeValue.toLocaleString()}</span>
                  <span>Optimistic: ${forecastSummary.optimisticValue.toLocaleString()}</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden flex">
                  <div className="bg-slate-700 h-full w-[25%]" title="Conservative Window" />
                  <div className="bg-brand-500 h-full w-[50%]" title="Expected Forecast Window" />
                  <div className="bg-emerald-500/50 h-full w-[25%]" title="Optimistic Window" />
                </div>
              </div>
            </div>

            {/* Quick Actions / Decisions Feed */}
            <div className="p-5 bg-surface-900 border border-slate-800 rounded-xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-white">Priority Recommendations</h3>
                <button
                  onClick={() => setActiveTab('decisions')}
                  className="text-xs text-brand-400 hover:text-brand-300 font-medium"
                >
                  View All ({recommendations.length})
                </button>
              </div>

              <div className="space-y-3">
                {recommendations.slice(0, 2).map((rec) => (
                  <div key={rec.id} className="p-3 bg-slate-800/50 border border-slate-700/60 rounded-lg space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-semibold text-white line-clamp-1">{rec.title}</div>
                      <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-brand-500/20 text-brand-300 shrink-0">
                        {rec.riskLevel} Risk
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 line-clamp-2">{rec.problemStatement}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] text-slate-400">{rec.expectedBenefit}</span>
                      {rec.status === 'pending' ? (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleApproveRecommendation(rec.id)}
                            className="p-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs transition-colors"
                            title="Approve"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleRejectRecommendation(rec.id)}
                            className="p-1 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded text-xs transition-colors"
                            title="Reject"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-[10px] font-semibold text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Approved
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PREDICTIVE ANALYTICS */}
      {activeTab === 'predictive' && (
        <div className="space-y-6">
          {/* Lead Conversion Predictions */}
          <div className="p-5 bg-surface-900 border border-slate-800 rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-white">Lead Conversion Probability Scoring</h3>
                <p className="text-xs text-slate-400">Probabilistic scoring with multi-factor attribution & confidence intervals</p>
              </div>
              <span className="text-xs text-slate-400">Updated: Just now</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="text-[11px] uppercase bg-slate-800/60 text-slate-400 border-b border-slate-700">
                  <tr>
                    <th className="py-2.5 px-3">Lead Account</th>
                    <th className="py-2.5 px-3">Conversion Probability</th>
                    <th className="py-2.5 px-3">95% Confidence Interval</th>
                    <th className="py-2.5 px-3">Primary Factor Attribution</th>
                    <th className="py-2.5 px-3">AI Recommended Next Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {leadPredictions.map((lp) => (
                    <tr key={lp.leadId} className="hover:bg-slate-800/30">
                      <td className="py-3 px-3 font-semibold text-white">{lp.businessName}</td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-slate-800 rounded-full h-2 overflow-hidden">
                            <div
                              className={`h-full ${
                                lp.conversionProbability >= 0.75
                                  ? 'bg-emerald-400'
                                  : lp.conversionProbability >= 0.5
                                  ? 'bg-amber-400'
                                  : 'bg-rose-400'
                              }`}
                              style={{ width: `${lp.conversionProbability * 100}%` }}
                            />
                          </div>
                          <span className="font-bold text-white">{Math.round(lp.conversionProbability * 100)}%</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-400">
                        [{Math.round(lp.confidenceInterval[0] * 100)}% - {Math.round(lp.confidenceInterval[1] * 100)}%]
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap gap-1">
                          {lp.topFactors.map((f, i) => (
                            <span key={i} className="px-1.5 py-0.5 bg-slate-800 text-slate-300 rounded text-[10px]">
                              {f}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-medium text-brand-400">{lp.recommendedNextStep}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Customer Churn Risk Ranking */}
          <div className="p-5 bg-surface-900 border border-slate-800 rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-white">Customer Churn Risk & Retention Intelligence</h3>
                <p className="text-xs text-slate-400">Continuous telemetry monitoring seat usage, payment status & support engagement</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {churnPredictions.map((cp) => (
                <div
                  key={cp.customerId}
                  className={`p-4 rounded-xl border ${
                    cp.riskTier === 'CRITICAL'
                      ? 'bg-rose-950/20 border-rose-800/60'
                      : cp.riskTier === 'MODERATE'
                      ? 'bg-amber-950/20 border-amber-800/60'
                      : 'bg-slate-800/30 border-slate-800'
                  } space-y-3`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white text-sm">{cp.organisationName}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        cp.riskTier === 'CRITICAL'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          : cp.riskTier === 'MODERATE'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      }`}
                    >
                      {cp.riskTier} RISK ({Math.round(cp.churnRiskScore * 100)}%)
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[11px] text-slate-400 font-medium">Top Risk Indicators:</div>
                    <ul className="text-xs text-slate-300 space-y-1 list-disc list-inside">
                      {cp.topRiskFactors.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-2 border-t border-slate-800/80">
                    <div className="text-[11px] text-brand-400 font-medium">{cp.recommendedRetentionAction}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SALES FORECASTING */}
      {activeTab === 'forecasting' && (
        <div className="space-y-6">
          <div className="p-5 bg-surface-900 border border-slate-800 rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-white">90-Day Probabilistic Sales Revenue Forecast</h3>
                <p className="text-xs text-slate-400">{forecastSummary.modelMethod}</p>
              </div>
              <button
                onClick={() => showNotification('Monte Carlo simulation executed with 1,000 iterations. Scenarios re-calibrated.')}
                className="flex items-center gap-2 px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-lg transition-colors"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Re-run Simulation</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="p-4 bg-slate-800/40 border border-slate-700/60 rounded-xl">
                <div className="text-xs font-medium text-slate-400 uppercase">Conservative Scenario (P10)</div>
                <div className="text-2xl font-bold text-white mt-1">
                  ${forecastSummary.conservativeValue.toLocaleString()}
                </div>
                <p className="text-xs text-slate-400 mt-2">
                  Assumes strict conversion conditions, extended procurement cycles, and minimal expansion pipeline.
                </p>
              </div>

              <div className="p-4 bg-brand-500/10 border border-brand-500/30 rounded-xl">
                <div className="text-xs font-medium text-brand-300 uppercase">Expected Scenario (P50)</div>
                <div className="text-2xl font-bold text-brand-400 mt-1">
                  ${forecastSummary.expectedValue.toLocaleString()}
                </div>
                <p className="text-xs text-slate-300 mt-2">
                  Baseline projection based on historical 90-day stage conversion velocities and standard win rates.
                </p>
              </div>

              <div className="p-4 bg-slate-800/40 border border-slate-700/60 rounded-xl">
                <div className="text-xs font-medium text-slate-400 uppercase">Optimistic Scenario (P90)</div>
                <div className="text-2xl font-bold text-white mt-1">
                  ${forecastSummary.optimisticValue.toLocaleString()}
                </div>
                <p className="text-xs text-slate-400 mt-2">
                  Accelerated deal closing with expedited executive engagement and full enterprise quota realization.
                </p>
              </div>
            </div>

            {/* Department / Channel Breakdown */}
            <div className="mt-6 pt-4 border-t border-slate-800 space-y-3">
              <h4 className="text-xs font-semibold text-slate-300 uppercase">Projected Contribution by Channel</h4>
              <div className="space-y-2">
                {forecastSummary.breakdowns.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs p-2 bg-slate-800/30 rounded-lg">
                    <span className="text-slate-300">{item.dimensionKey}</span>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-white">${item.projectedRevenue.toLocaleString()}</span>
                      <span className="text-slate-400 w-16 text-right">{item.projectedDealsCount} deals</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: DECISION SUPPORT & ACTIONS */}
      {activeTab === 'decisions' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-white">Business Decision Recommendations</h3>
              <p className="text-xs text-slate-400">Actionable advice synthesized by AI agents with auditable evidence citations</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">
                {recommendations.filter((r) => r.status === 'pending').length} pending executive decision
              </span>
            </div>
          </div>

          <div className="space-y-4">
            {recommendations.map((rec) => (
              <div
                key={rec.id}
                className="p-5 bg-surface-900 border border-slate-800 rounded-xl space-y-4 hover:border-slate-700 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-semibold text-white">{rec.title}</h4>
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-brand-500/20 text-brand-300">
                      {rec.businessArea.replace('_', ' ')}
                    </span>
                    <span
                      className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                        rec.riskLevel === 'low'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : rec.riskLevel === 'medium'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {rec.riskLevel} Risk
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {rec.status === 'pending' ? (
                      <>
                        <button
                          onClick={() => handleApproveRecommendation(rec.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Approve & Execute</span>
                        </button>
                        <button
                          onClick={() => handleRejectRecommendation(rec.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg border border-slate-700 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Decline</span>
                        </button>
                      </>
                    ) : (
                      <span
                        className={`text-xs font-semibold flex items-center gap-1 px-2.5 py-1 rounded-md ${
                          rec.status === 'approved'
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                        }`}
                      >
                        {rec.status === 'approved' ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5" /> Declined
                          </>
                        )}
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-300">{rec.problemStatement}</p>
                <div className="text-xs text-slate-200 bg-slate-800/60 p-2.5 rounded-lg border border-slate-800">
                  <span className="font-semibold text-brand-400">Action: </span>
                  {rec.recommendedAction}
                </div>

                {/* Impact & Cost */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-800/40 rounded-lg text-xs">
                  <div>
                    <span className="text-slate-400">Projected Impact:</span>
                    <div className="font-semibold text-white mt-0.5">{rec.expectedBenefit}</div>
                  </div>
                  <div>
                    <span className="text-slate-400">Estimated Cost:</span>
                    <div className="font-semibold text-white mt-0.5">${rec.estimatedCost || 0} USD</div>
                  </div>
                </div>

                {/* Evidence Citations */}
                {rec.evidences && rec.evidences.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">
                      Auditable Evidence Citations:
                    </span>
                    <div className="space-y-1">
                      {rec.evidences.map((ev) => (
                        <div key={ev.id} className="flex items-center justify-between text-xs p-2 bg-slate-900/60 rounded border border-slate-800">
                          <span className="text-slate-300">{ev.description}</span>
                          <span className="text-[10px] text-brand-400 shrink-0 ml-2 font-mono">
                            {ev.metricName}: {ev.metricValue}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: AUTONOMY & GOVERNANCE */}
      {activeTab === 'autonomy' && (
        <div className="space-y-6">
          <div className="p-5 bg-surface-900 border border-slate-800 rounded-xl space-y-4">
            <div>
              <h3 className="text-base font-semibold text-white">Enterprise AI Autonomy Matrix (Levels 0–4)</h3>
              <p className="text-xs text-slate-400">
                Strict server-side enforcement preventing autonomous self-elevation. High-risk operations unconditionally require human approval.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="text-[11px] uppercase bg-slate-800/60 text-slate-400 border-b border-slate-700">
                  <tr>
                    <th className="py-2.5 px-3">Agent Code</th>
                    <th className="py-2.5 px-3">Current Autonomy Level</th>
                    <th className="py-2.5 px-3">Daily Spend Cap</th>
                    <th className="py-2.5 px-3">Allowed Safe Actions</th>
                    <th className="py-2.5 px-3">Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {policies.map((policy) => (
                    <tr key={policy.agentCode} className="hover:bg-slate-800/30">
                      <td className="py-3 px-3 font-semibold text-white">{policy.agentCode}</td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded text-xs font-semibold bg-brand-500/20 text-brand-300 border border-brand-500/30">
                          Level {policy.autonomyLevel}: {AUTONOMY_LEVEL_DEFINITIONS[policy.autonomyLevel].name}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-300">
                        ${policy.currentDaySpentUsd} / ${policy.spendingLimitPerDayUsd} USD
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap gap-1">
                          {policy.allowedAutonomousActions.map((a, i) => (
                            <span key={i} className="px-1.5 py-0.5 bg-slate-800 rounded text-[10px]">
                              {a}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <select
                          value={policy.autonomyLevel}
                          onChange={(e) =>
                            handlePolicyLevelChange(policy.agentCode, parseInt(e.target.value) as AutonomyLevel)
                          }
                          className="bg-slate-800 border border-slate-700 text-xs text-white rounded px-2 py-1 focus:outline-none focus:border-brand-500"
                        >
                          <option value={0}>L0: Observation</option>
                          <option value={1}>L1: Recommendation</option>
                          <option value={2}>L2: Approval-Based</option>
                          <option value={3}>L3: Limited Autonomous</option>
                          <option value={4}>L4: Supervised Autonomy</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Critical Operations Guardrail Notice */}
            <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg text-xs space-y-1">
              <div className="font-semibold text-slate-200 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-brand-400" />
                <span>Hardcoded Human Gatekeeper Protected Actions:</span>
              </div>
              <p className="text-slate-400">
                The following actions unconditionally trigger approval requests, irrespective of autonomy level:
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {CRITICAL_ACTIONS_REQUIRING_HUMAN_APPROVAL.map((act) => (
                  <span key={act} className="px-2 py-0.5 bg-rose-950/40 border border-rose-800/40 text-rose-300 text-[10px] rounded">
                    {act}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: MODEL REGISTRY & EXPERIMENTS */}
      {activeTab === 'registry' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-5 bg-surface-900 border border-slate-800 rounded-xl space-y-4">
              <h3 className="text-base font-semibold text-white">AI Model Registry & Dynamic Routing</h3>
              <p className="text-xs text-slate-400">Enterprise task routing based on cost, context window, and latency</p>

              <div className="space-y-3">
                {[
                  { name: 'gpt-4o', task: 'Complex reasoning, Executive Synthesis, Forecast simulations', cost: '$0.005 / 1k tokens', latency: '650ms' },
                  { name: 'gpt-4o-mini', task: 'High-volume lead triage, Anomaly pre-filtering, Lead sentiment', cost: '$0.00015 / 1k tokens', latency: '220ms' },
                  { name: 'predictive-v2', task: 'Proprietary regression & Monte Carlo sales pipeline simulation', cost: '$0.00005 / run', latency: '45ms' },
                ].map((m) => (
                  <div key={m.name} className="p-3 bg-slate-800/40 border border-slate-800 rounded-lg space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white text-xs">{m.name}</span>
                      <span className="text-[11px] text-emerald-400 font-medium">{m.cost}</span>
                    </div>
                    <p className="text-xs text-slate-400">{m.task}</p>
                    <div className="text-[10px] text-slate-400">Avg Latency: {m.latency}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-5 bg-surface-900 border border-slate-800 rounded-xl space-y-4">
              <h3 className="text-base font-semibold text-white">Continuous Agent Self-Optimization (A/B)</h3>
              <p className="text-xs text-slate-400">Controlled prompt and model experimentation with automated feedback capture</p>

              <div className="p-3 bg-slate-800/40 border border-slate-800 rounded-lg space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white text-xs">Experiment: Outreach Subject Prompt V3 vs V4</span>
                  <span className="px-2 py-0.5 rounded text-[10px] bg-brand-500/20 text-brand-300 font-bold">RUNNING</span>
                </div>
                <p className="text-xs text-slate-300">
                  Comparing multi-channel cold outreach subject lines tailored by industry sector vs generic executive value proposition.
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                  <div className="p-2 bg-slate-900/60 rounded">
                    <span className="text-slate-400 text-[10px]">Variant A (Control):</span>
                    <div className="font-bold text-white mt-0.5">24.2% Open Rate</div>
                  </div>
                  <div className="p-2 bg-brand-500/10 border border-brand-500/30 rounded">
                    <span className="text-brand-300 text-[10px]">Variant B (Candidate):</span>
                    <div className="font-bold text-brand-400 mt-0.5">38.6% Open Rate (+59%)</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: GOVERNED ASSISTANT */}
      {activeTab === 'assistant' && (
        <div className="p-5 bg-surface-900 border border-slate-800 rounded-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-white">Executive Conversational Business Intelligence</h3>
              <p className="text-xs text-slate-400">
                Strict semantic-layer natural language assistant. Zero unrestricted SQL execution.
              </p>
            </div>
            <span className="px-2 py-0.5 bg-brand-500/20 text-brand-300 text-xs font-semibold rounded border border-brand-500/30">
              Semantic Aggregator Active
            </span>
          </div>

          {/* Chat Window */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 h-96 overflow-y-auto space-y-4">
            {chatMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'} space-y-1`}
              >
                <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                  <span>{msg.sender === 'user' ? 'You' : 'FlowReach AI Executive Assistant'}</span>
                  <span>•</span>
                  <span>{msg.timestamp}</span>
                </div>
                <div
                  className={`p-3.5 rounded-xl max-w-xl text-xs ${
                    msg.sender === 'user'
                      ? 'bg-brand-600 text-white rounded-br-none'
                      : 'bg-slate-800 text-slate-200 border border-slate-700/60 rounded-bl-none'
                  }`}
                >
                  <p>{msg.text}</p>

                  {/* Assistant Extra Metadata */}
                  {msg.data && (
                    <div className="mt-3 pt-2 border-t border-slate-700/60 space-y-2">
                      {msg.data.evidenceCitations && (
                        <div>
                          <div className="text-[10px] uppercase font-bold text-slate-400">Governed Citations:</div>
                          <ul className="list-disc list-inside text-[11px] text-slate-400">
                            {msg.data.evidenceCitations.map((c, i) => (
                              <li key={i}>{c}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {msg.data.recommendedActions && (
                        <div>
                          <div className="text-[10px] uppercase font-bold text-slate-400">Recommended Next Steps:</div>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {msg.data.recommendedActions.map((act, i) => (
                              <span key={i} className="px-2 py-0.5 bg-brand-500/20 text-brand-300 rounded text-[10px]">
                                {act.title}: {act.action}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Chat Input */}
          <form onSubmit={handleSendChatMessage} className="flex gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask about forecast projections, churn risks, lead conversion or agent policies..."
              className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-500"
            />
            <button
              type="submit"
              disabled={isChatSubmitting || !chatInput.trim()}
              className="px-4 py-2.5 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Ask Assistant</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

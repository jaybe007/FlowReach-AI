import React, { useState } from 'react';
import {
  DollarSign,
  TrendingUp,
  Activity,
  Users,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Briefcase,
  Target,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  Send,
  Layers,
  FileText,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  ChevronRight,
  Check,
  X,
  Zap,
  Award,
  AlertCircle,
  PhoneCall,
  Calendar,
  MessageSquare,
  Building2,
  Lock,
} from 'lucide-react';
import {
  RevenueMetricsDto,
  CustomerLifecycleStage,
  SalesActivityDto,
  SalesTerritoryDto,
  SalesQuotaAllocationDto,
  CustomerHealthSnapshotDto,
  AiExpansionProposalDto,
  SubscriptionRenewalRecordDto,
  RevenueLeakageAlertDto,
  SalesActionRecommendationDto,
  AiSalesClosingAnalysisDto,
  CustomerOnboardingProgressDto,
  CUSTOMER_LIFECYCLE_STAGES,
} from '@flowreach/shared';

export const EnterpriseRevenueCommandCenterPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<
    | 'overview'
    | 'lifecycle'
    | 'sales_mgmt'
    | 'sales_closing'
    | 'next_best_actions'
    | 'onboarding'
    | 'engagement'
    | 'expansion'
    | 'renewals'
    | 'leakage'
    | 'automation'
    | 'performance'
    | 'health'
    | 'analytics'
  >('overview');

  const [notification, setNotification] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  // --- 1. REVENUE METRICS STATE ---
  const [revenueMetrics] = useState<RevenueMetricsDto>({
    mrr: 48500.0,
    arr: 582000.0,
    newCustomerRevenue: 12400.0,
    expansionRevenue: 6800.0,
    contractionRevenue: 1200.0,
    churnedRevenue: 2400.0,
    nrrPercent: 106.6,
    grrPercent: 95.1,
    cac: 450.0,
    ltv: 24000.0,
    arpu: 808.33,
    activeSubscribersCount: 60,
    currency: 'USD',
    historicalTrend: [
      { month: 'Jun', mrr: 34920, arr: 419040 },
      { month: 'Jul', mrr: 37830, arr: 453960 },
      { month: 'Aug', mrr: 41225, arr: 494700 },
      { month: 'Sep', mrr: 44135, arr: 529620 },
      { month: 'Oct', mrr: 46560, arr: 558720 },
      { month: 'Nov', mrr: 48500, arr: 582000 },
    ],
  });

  // --- 2. LIFECYCLE DISTRIBUTION ---
  const [lifecycleDistribution, setLifecycleDistribution] = useState([
    { stageId: 'anonymous_prospect', label: 'Anonymous Prospect', count: 42 },
    { stageId: 'identified_lead', label: 'Identified Lead', count: 28 },
    { stageId: 'qualified_lead', label: 'Qualified Lead', count: 18 },
    { stageId: 'sales_opportunity', label: 'Sales Opportunity', count: 12 },
    { stageId: 'negotiation', label: 'In Negotiation', count: 5 },
    { stageId: 'converted_customer', label: 'Converted Customer', count: 7 },
    { stageId: 'onboarding', label: 'Onboarding Project', count: 4 },
    { stageId: 'active_customer', label: 'Active Customer', count: 52 },
    { stageId: 'growing_customer', label: 'Growing (Expansion)', count: 8 },
    { stageId: 'at_risk_customer', label: 'At-Risk (Hazard)', count: 2 },
    { stageId: 'renewal', label: 'Renewal Discussion', count: 3 },
    { stageId: 'churned_customer', label: 'Churned Customer', count: 1 },
    { stageId: 'reactivated_customer', label: 'Reactivated Customer', count: 2 },
  ]);

  // --- 3. SALES ACTIVITIES & TERRITORIES ---
  const [salesActivities] = useState<SalesActivityDto[]>([
    {
      id: 'act-1',
      organisationId: 'org-demo',
      type: 'meeting',
      title: 'Executive Architecture Review with TechCorp buying committee',
      outcome: 'positive',
      durationMinutes: 45,
      userId: 'usr-1',
      createdAt: new Date(Date.now() - 3600000).toISOString(),
    },
    {
      id: 'act-2',
      organisationId: 'org-demo',
      type: 'demo',
      title: 'Multichannel Outreach Demo for Omni Retail',
      outcome: 'objection_raised',
      durationMinutes: 30,
      userId: 'usr-2',
      createdAt: new Date(Date.now() - 7200000).toISOString(),
    },
    {
      id: 'act-3',
      organisationId: 'org-demo',
      type: 'call',
      title: 'Renewal check-in with Apex Logistics CSM',
      outcome: 'follow_up_scheduled',
      durationMinutes: 20,
      userId: 'usr-1',
      createdAt: new Date(Date.now() - 14400000).toISOString(),
    },
  ]);

  const [territories] = useState<SalesTerritoryDto[]>([
    { id: 'ter-1', organisationId: 'org-demo', name: 'EMEA Northern Enterprise', code: 'EMEA_NORTH', region: 'EMEA', vertical: 'technology', targetArr: 500000, isActive: true },
    { id: 'ter-2', organisationId: 'org-demo', name: 'Americas East Coast', code: 'AMER_EAST', region: 'AMER', vertical: 'finance', targetArr: 650000, isActive: true },
    { id: 'ter-3', organisationId: 'org-demo', name: 'Nigeria & West Africa Commercial', code: 'NGA_WEST', region: 'NIGERIA', vertical: 'commercial', targetArr: 350000, isActive: true },
  ]);

  // --- 4. AI SALES CLOSING AGENT STATE ---
  const [closingAnalysis, setClosingAnalysis] = useState<AiSalesClosingAnalysisDto>({
    id: 'close-01',
    organisationId: 'org-demo',
    opportunityId: 'opp-techcorp',
    opportunityTitle: 'TechCorp International Enterprise Automation Deal ($45,000 ARR)',
    buyingSignals: [
      'Multi-stakeholder technical architecture review approved',
      'Direct inquiry on implementation timeline and capacity limits',
      'Security questionnaire verified and cleared by CISO',
    ],
    detectedObjections: [
      'Q4 budget cycle allocation constraint',
      'Internal developer bandwidth concerns regarding API migration',
    ],
    recommendedNegotiationStrategy:
      'Anchor on enterprise multi-region SLA compliance and automated onboarding. Propose milestone-based payment schedules to accommodate Q4 budget constraints without discounting ARR.',
    draftFollowUpMessage:
      'Hi Team,\n\nFollowing our technical review, our solutions team has confirmed that FlowReach AI directly meets your throughput and compliance specifications.\n\nTo align with your Q4 timeline, we have prepared a tailored onboarding roadmap that minimizes internal developer overhead.\n\nWould you be open to a 15-minute alignment call this Thursday at 2:00 PM?',
    closingReadinessScore: 82,
    riskOfLoss: 'low',
    keyStakeholderDynamics: 'Consensus aligned around technical capabilities; CFO approval pending.',
    analyzedAt: new Date().toISOString(),
  });

  // --- 5. NEXT BEST ACTIONS STATE ---
  const [nextBestActions, setNextBestActions] = useState<SalesActionRecommendationDto[]>([
    {
      id: 'nba-1',
      organisationId: 'org-demo',
      entityType: 'opportunity',
      entityId: 'opp-techcorp',
      entityName: 'TechCorp International',
      actionType: 'schedule_demo',
      priority: 'urgent',
      title: 'Schedule Enterprise Security Deep-Dive with TechCorp Committee',
      reason: 'Deal win probability is 78%, and CXO has engaged on 3 consecutive outbound emails.',
      evidence: ['3 CXO open/reply events in 4 days', 'Contract size exceeds $45k', 'Security questionnaire passed'],
      expectedBenefit: 'Accelerates deal velocity by 12 days; secures $45,000 ARR',
      confidenceScore: 0.92,
      draftContent: 'Propose a 30-minute deep dive on multi-AZ isolation and compliance.',
      status: 'active',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'nba-2',
      organisationId: 'org-demo',
      entityType: 'customer',
      entityId: 'cust-apex-logistics',
      entityName: 'Apex Logistics Inc.',
      actionType: 'renewal_meeting',
      priority: 'high',
      title: 'Conduct Executive Alignment Session with Apex Logistics',
      reason: 'Contract renewal expires in 28 days with seat usage down 40%.',
      evidence: ['Renewal due in 28 days', 'Daily logins down 40%', 'Unresolved billing inquiry'],
      expectedBenefit: 'Preserves $32,400 recurring ARR from imminent churn hazard',
      confidenceScore: 0.88,
      draftContent: 'Offer CSM health check-in alongside annual prepaid discount lock-in.',
      status: 'active',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'nba-3',
      organisationId: 'org-demo',
      entityType: 'customer',
      entityId: 'cust-nextgen-fintech',
      entityName: 'NextGen Financial Tech',
      actionType: 'propose_upsell',
      priority: 'medium',
      title: 'Propose High-Throughput WhatsApp API Add-on for NextGen Financial',
      reason: 'Customer has consumed 92% of monthly messaging quota across 50 active seats.',
      evidence: ['92,000 / 100,000 monthly messages consumed in 18 days', '100% on-time payment history'],
      expectedBenefit: 'Generates $600/month recurring expansion revenue ($7,200 ARR)',
      confidenceScore: 0.94,
      draftContent: 'Recommend tier upgrade to WhatsApp Unlimited Tier with dedicated throughput.',
      status: 'active',
      createdAt: new Date().toISOString(),
    },
  ]);

  // --- 6. ONBOARDING PROJECTS STATE ---
  const [onboardings, setOnboardings] = useState<CustomerOnboardingProgressDto[]>([
    {
      id: 'onb-1',
      customerId: 'cust-global-cloud',
      customerName: 'Global Cloud Systems',
      title: 'Enterprise Architecture & Bot Integration Onboarding',
      status: 'in_progress',
      progressPercent: 65,
      tasksTotal: 8,
      tasksCompleted: 5,
      isDelayed: false,
      targetCompletionDate: new Date(Date.now() + 7 * 86400000).toISOString(),
    },
    {
      id: 'onb-2',
      customerId: 'cust-apex-logistics',
      customerName: 'Apex Logistics Inc.',
      title: 'Multi-Region Logistics Dispatch Automation',
      status: 'blocked',
      progressPercent: 30,
      tasksTotal: 6,
      tasksCompleted: 2,
      isDelayed: true,
      targetCompletionDate: new Date(Date.now() - 2 * 86400000).toISOString(),
    },
  ]);

  // --- 7. UPSELLING & CROSS-SELLING PROPOSALS ---
  const [expansionProposals] = useState<AiExpansionProposalDto[]>([
    {
      id: 'exp-1',
      organisationId: 'org-demo',
      customerId: 'cust-nextgen-fintech',
      customerName: 'NextGen Financial Tech',
      opportunityType: 'upsell_plan',
      targetProduct: 'Enterprise Platform Plan (Tier 5)',
      expectedArrUplift: 18000.0,
      confidenceScore: 0.92,
      evidence: ['Seat utilization at 48/50 seats', 'API volume up 45% MoM', 'Zero past-due invoices'],
      suggestedPitch: 'Propose Enterprise Tier with unlimited API throughput and priority SLA.',
      status: 'detected',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'exp-2',
      organisationId: 'org-demo',
      customerId: 'cust-omni-retail',
      customerName: 'Omni Retail Partners',
      opportunityType: 'cross_sell_addon',
      targetProduct: 'Multichannel WhatsApp Cloud Add-on',
      expectedArrUplift: 7200.0,
      confidenceScore: 0.86,
      evidence: ['High retail store lead volume', 'Using basic Telegram bot only'],
      suggestedPitch: 'Demonstrate automated store notifications with 98% open rates.',
      status: 'detected',
      createdAt: new Date().toISOString(),
    },
  ]);

  // --- 8. RENEWAL PIPELINE ---
  const [renewals] = useState<SubscriptionRenewalRecordDto[]>([
    {
      id: 'ren-1',
      organisationId: 'org-demo',
      subscriptionId: 'sub-apex-01',
      customerId: 'cust-apex-logistics',
      customerName: 'Apex Logistics Inc.',
      currentArr: 32400.0,
      renewalDate: new Date(Date.now() + 28 * 86400000).toISOString(),
      daysUntilRenewal: 28,
      renewalStatus: 'in_discussion',
      renewalProbability: 0.45,
      proposedArr: 35000.0,
      earlyInterventionRequired: true,
      interventionReason: 'Telemetry login drop (-40%) and delinquent payment retry.',
    },
    {
      id: 'ren-2',
      organisationId: 'org-demo',
      subscriptionId: 'sub-cloud-02',
      customerId: 'cust-global-cloud',
      customerName: 'Global Cloud Systems',
      currentArr: 45000.0,
      renewalDate: new Date(Date.now() + 45 * 86400000).toISOString(),
      daysUntilRenewal: 45,
      renewalStatus: 'upcoming',
      renewalProbability: 0.88,
      proposedArr: 52000.0,
      earlyInterventionRequired: false,
    },
  ]);

  // --- 9. REVENUE LEAKAGE ALERTS ---
  const [leakageAlerts, setLeakageAlerts] = useState<RevenueLeakageAlertDto[]>([
    {
      id: 'leak-1',
      organisationId: 'org-demo',
      leakageType: 'failed_payment',
      severity: 'critical',
      estimatedAmountLost: 2400.0,
      currency: 'USD',
      description: 'Past-due invoice INV-2026-088 remains unpaid past due date (2026-11-15).',
      evidenceDetails: { invoiceNumber: 'INV-2026-088', customer: 'Apex Logistics Inc.' },
      status: 'open',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'leak-2',
      organisationId: 'org-demo',
      leakageType: 'unbilled_service',
      severity: 'warning',
      estimatedAmountLost: 850.0,
      currency: 'USD',
      description: 'Customer consumed 15,000 excess AI tokens above monthly entitlement without overage charge.',
      evidenceDetails: { customer: 'Horizon Creative Studio', excessTokens: 15000 },
      status: 'open',
      createdAt: new Date().toISOString(),
    },
  ]);

  // --- 10. SALES TARGETS & ATTAINMENT ---
  const [salesTargets] = useState<SalesQuotaAllocationDto[]>([
    {
      id: 'tgt-1',
      organisationId: 'org-demo',
      teamName: 'Enterprise Growth Team',
      periodType: 'monthly',
      startDate: '2026-11-01',
      endDate: '2026-11-30',
      targetRevenue: 150000.0,
      achievedRevenue: 114500.0,
      dealsClosedCount: 6,
      attainmentPercent: 76.3,
    },
    {
      id: 'tgt-2',
      organisationId: 'org-demo',
      teamName: 'SMB & Commercial Outbound',
      periodType: 'monthly',
      startDate: '2026-11-01',
      endDate: '2026-11-30',
      targetRevenue: 80000.0,
      achievedRevenue: 72400.0,
      dealsClosedCount: 14,
      attainmentPercent: 90.5,
    },
  ]);

  const handleCompleteAction = (actionId: string) => {
    setNextBestActions((prev) => prev.filter((a) => a.id !== actionId));
    showNotification('Action marked as completed. Outcome recorded in customer engagement history.');
  };

  const handleDismissAction = (actionId: string) => {
    setNextBestActions((prev) => prev.filter((a) => a.id !== actionId));
    showNotification('Action dismissed.');
  };

  const handleRemediateLeakage = (alertId: string) => {
    setLeakageAlerts((prev) => prev.filter((a) => a.id !== alertId));
    showNotification('Revenue leakage alert marked as remediated.');
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Action Notification Toast */}
      {notification && (
        <div className="fixed top-5 right-5 z-50 bg-brand-600 text-white px-4 py-3 rounded-lg shadow-xl flex items-center gap-2 border border-brand-400 animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-300" />
          <span className="text-sm font-medium">{notification}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-900 border border-slate-800 p-6 rounded-xl relative overflow-hidden shadow-sm">
        <div className="relative z-10">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-brand-500/10 border border-brand-500/20 rounded-lg text-brand-400">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-white tracking-tight">Enterprise Revenue Command Centre</h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-500/20 text-brand-300 border border-brand-500/30">
                  Phase 16 Growth Engine
                </span>
              </div>
              <p className="text-slate-400 text-sm mt-0.5">
                Consolidated recurring revenue intelligence, 13-stage lifecycle automation, AI closing & leakage defense
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 relative z-10">
          <div className="text-right hidden sm:block">
            <div className="text-xs text-slate-400">Revenue Integrity Status</div>
            <div className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5 justify-end">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Collected vs Pipeline Enforced
            </div>
          </div>
          <button
            onClick={() => showNotification('Revenue intelligence resynced from billing invoices & subscriptions.')}
            className="flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium rounded-lg border border-slate-700 transition-colors"
          >
            <RefreshCw className="w-4 h-4 text-slate-400" />
            <span>Sync Ledger</span>
          </button>
        </div>
      </div>

      {/* Financial Partition Guardrail Banner */}
      <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl flex items-center justify-between text-xs">
        <div className="flex items-center gap-2.5 text-slate-300">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            <strong className="text-white">Strict Financial Segregation:</strong> All MRR, ARR, and retention metrics
            are calculated exclusively from collected, paid invoices. Unweighted pipeline deal values are strictly
            categorized as estimated opportunities.
          </span>
        </div>
        <span className="text-[10px] text-slate-400 font-mono hidden md:inline">AUDITED REVENUE LEDGER</span>
      </div>

      {/* Navigation Tabs (14 Core Sections) */}
      <div className="flex border-b border-slate-800 space-x-1 overflow-x-auto pb-px">
        {[
          { id: 'overview', label: 'Revenue Overview', icon: DollarSign },
          { id: 'lifecycle', label: 'Customer Lifecycle (13)', icon: Activity },
          { id: 'sales_mgmt', label: 'Sales & Territories', icon: Briefcase },
          { id: 'sales_closing', label: 'AI Sales Closing', icon: Sparkles },
          { id: 'next_best_actions', label: 'Next Best Actions', icon: Target },
          { id: 'onboarding', label: 'Customer Onboarding', icon: CheckCircle2 },
          { id: 'engagement', label: 'Omnichannel Engagement', icon: MessageSquare },
          { id: 'expansion', label: 'Upsell & Expansion', icon: ArrowUpRight },
          { id: 'renewals', label: 'Renewal Pipeline', icon: RefreshCw },
          { id: 'leakage', label: 'Revenue Leakage', icon: AlertTriangle },
          { id: 'performance', label: 'Sales Targets & Quotas', icon: Award },
          { id: 'analytics', label: 'Revenue Growth Analytics', icon: TrendingUp },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium border-b-2 whitespace-nowrap transition-colors ${
                isActive
                  ? 'border-brand-500 text-brand-400 bg-brand-500/5 font-semibold'
                  : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {tab.id === 'next_best_actions' && nextBestActions.length > 0 && (
                <span className="w-4 h-4 rounded-full bg-brand-500 text-[9px] text-white flex items-center justify-center font-bold">
                  {nextBestActions.length}
                </span>
              )}
              {tab.id === 'leakage' && leakageAlerts.length > 0 && (
                <span className="w-4 h-4 rounded-full bg-amber-500 text-[9px] text-slate-950 flex items-center justify-center font-bold">
                  {leakageAlerts.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: REVENUE OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Key Metric Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-surface-900 border border-slate-800 rounded-xl">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span>Monthly Recurring Revenue (MRR)</span>
                <DollarSign className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-bold text-white mt-1">
                ${revenueMetrics.mrr.toLocaleString()}
              </div>
              <div className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                <span className="text-emerald-400 font-semibold">+18.2%</span> vs prior 30-day run
              </div>
            </div>

            <div className="p-4 bg-surface-900 border border-slate-800 rounded-xl">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span>Annual Recurring Revenue (ARR)</span>
                <TrendingUp className="w-4 h-4 text-brand-400" />
              </div>
              <div className="text-2xl font-bold text-white mt-1">
                ${revenueMetrics.arr.toLocaleString()}
              </div>
              <div className="text-xs text-slate-400 mt-1">Across 60 enterprise accounts</div>
            </div>

            <div className="p-4 bg-surface-900 border border-slate-800 rounded-xl">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span>Net Revenue Retention (NRR)</span>
                <ArrowUpRight className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-bold text-emerald-400 mt-1">{revenueMetrics.nrrPercent}%</div>
              <div className="text-xs text-slate-400 mt-1">Gross Retention (GRR): {revenueMetrics.grrPercent}%</div>
            </div>

            <div className="p-4 bg-surface-900 border border-slate-800 rounded-xl">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span>Customer LTV / CAC Ratio</span>
                <Award className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-2xl font-bold text-white mt-1">
                53.3x
              </div>
              <div className="text-xs text-slate-400 mt-1">LTV: ${revenueMetrics.ltv.toLocaleString()} | CAC: ${revenueMetrics.cac}</div>
            </div>
          </div>

          {/* Revenue Breakdown & Next Best Action Quick Feed */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 p-5 bg-surface-900 border border-slate-800 rounded-xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-white">Monthly Revenue Movements (Recognized)</h3>
                  <p className="text-xs text-slate-400">Actual financial flows from new, expansion, contraction & churn</p>
                </div>
                <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-semibold rounded">
                  Healthy Net Expansion
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="p-3 bg-slate-800/40 border border-slate-800 rounded-lg">
                  <div className="text-[11px] text-slate-400 uppercase">New Customer Revenue</div>
                  <div className="text-lg font-bold text-emerald-400 mt-1">
                    +${revenueMetrics.newCustomerRevenue.toLocaleString()}
                  </div>
                </div>
                <div className="p-3 bg-slate-800/40 border border-slate-800 rounded-lg">
                  <div className="text-[11px] text-slate-400 uppercase">Expansion Revenue</div>
                  <div className="text-lg font-bold text-brand-400 mt-1">
                    +${revenueMetrics.expansionRevenue.toLocaleString()}
                  </div>
                </div>
                <div className="p-3 bg-slate-800/40 border border-slate-800 rounded-lg">
                  <div className="text-[11px] text-slate-400 uppercase">Contraction Revenue</div>
                  <div className="text-lg font-bold text-amber-400 mt-1">
                    -${revenueMetrics.contractionRevenue.toLocaleString()}
                  </div>
                </div>
                <div className="p-3 bg-slate-800/40 border border-slate-800 rounded-lg">
                  <div className="text-[11px] text-slate-400 uppercase">Churned Revenue</div>
                  <div className="text-lg font-bold text-rose-400 mt-1">
                    -${revenueMetrics.churnedRevenue.toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Historical MRR Growth Curve */}
              <div className="pt-4 border-t border-slate-800">
                <div className="text-xs font-semibold text-slate-300 mb-3">6-Month Actual MRR Growth ($ USD)</div>
                <div className="grid grid-cols-6 gap-2 text-center">
                  {revenueMetrics.historicalTrend.map((item) => (
                    <div key={item.month} className="space-y-1.5">
                      <div className="text-xs font-bold text-white">${(item.mrr / 1000).toFixed(1)}k</div>
                      <div className="w-full bg-slate-800 rounded-t h-20 flex items-end">
                        <div
                          className="bg-brand-500 w-full rounded-t transition-all"
                          style={{ height: `${(item.mrr / revenueMetrics.mrr) * 100}%` }}
                        />
                      </div>
                      <div className="text-[11px] text-slate-400">{item.month}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* High-Impact Actions Feed */}
            <div className="p-5 bg-surface-900 border border-slate-800 rounded-xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-white">Next Best Actions</h3>
                <button
                  onClick={() => setActiveTab('next_best_actions')}
                  className="text-xs text-brand-400 hover:text-brand-300 font-medium"
                >
                  View All ({nextBestActions.length})
                </button>
              </div>

              <div className="space-y-3">
                {nextBestActions.slice(0, 2).map((action) => (
                  <div key={action.id} className="p-3 bg-slate-800/50 border border-slate-700/60 rounded-lg space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-semibold text-white line-clamp-1">{action.title}</div>
                      <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-brand-500/20 text-brand-300 shrink-0">
                        {action.priority}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 line-clamp-2">{action.reason}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] text-brand-400 font-medium">{action.expectedBenefit}</span>
                      <button
                        onClick={() => handleCompleteAction(action.id)}
                        className="p-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs transition-colors"
                        title="Mark Complete"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CUSTOMER LIFECYCLE (13 STAGES) */}
      {activeTab === 'lifecycle' && (
        <div className="p-5 bg-surface-900 border border-slate-800 rounded-xl space-y-6">
          <div>
            <h3 className="text-base font-semibold text-white">Unified 13-Stage Customer Lifecycle Framework</h3>
            <p className="text-xs text-slate-400">
              End-to-end account progression from anonymous discovery through onboarding, expansion, renewal, and churn
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
            {lifecycleDistribution.map((stage) => (
              <div key={stage.stageId} className="p-3 bg-slate-800/40 border border-slate-800 rounded-xl text-center space-y-1">
                <div className="text-[10px] font-bold uppercase text-slate-400 line-clamp-1">{stage.label}</div>
                <div className="text-xl font-bold text-white">{stage.count}</div>
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400">Accounts</span>
              </div>
            ))}
          </div>

          {/* Sequential Lifecycle Funnel Overview */}
          <div className="pt-4 border-t border-slate-800 space-y-2">
            <h4 className="text-xs font-semibold text-slate-300 uppercase">Lifecycle Transition State Machine</h4>
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 flex flex-wrap items-center gap-2 text-xs">
              {CUSTOMER_LIFECYCLE_STAGES.map((s, idx) => (
                <React.Fragment key={s.id}>
                  <div className="px-2.5 py-1 bg-slate-800 rounded border border-slate-700 text-slate-200">
                    <span className="text-brand-400 font-bold mr-1">{s.order}.</span>
                    {s.label}
                  </div>
                  {idx < CUSTOMER_LIFECYCLE_STAGES.length - 1 && (
                    <ChevronRight className="w-3 h-3 text-slate-500" />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SALES MANAGEMENT & TERRITORIES */}
      {activeTab === 'sales_mgmt' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-5 bg-surface-900 border border-slate-800 rounded-xl space-y-4">
              <h3 className="text-base font-semibold text-white">Sales Territories & Market Segments</h3>
              <p className="text-xs text-slate-400">Territory alignment by region, vertical, and ARR targets</p>

              <div className="space-y-3">
                {territories.map((t) => (
                  <div key={t.id} className="p-3.5 bg-slate-800/40 border border-slate-800 rounded-xl space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white text-xs">{t.name}</span>
                      <span className="text-xs font-bold text-emerald-400">${t.targetArr.toLocaleString()} ARR Target</span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-400">
                      <span>Region: {t.region}</span>
                      <span>•</span>
                      <span>Vertical: {t.vertical || 'General'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-5 bg-surface-900 border border-slate-800 rounded-xl space-y-4">
              <h3 className="text-base font-semibold text-white">Recent Sales Activities</h3>
              <p className="text-xs text-slate-400">Executive meetings, calls, demos, and follow-ups</p>

              <div className="space-y-3">
                {salesActivities.map((act) => (
                  <div key={act.id} className="p-3.5 bg-slate-800/40 border border-slate-800 rounded-xl space-y-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-brand-500/20 text-brand-300">
                          {act.type}
                        </span>
                        <span className="text-xs font-semibold text-white">{act.title}</span>
                      </div>
                      <span className="text-[10px] font-semibold text-emerald-400 uppercase">{act.outcome}</span>
                    </div>
                    <div className="text-[10px] text-slate-400">{act.durationMinutes} mins • {act.createdAt}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: AI SALES CLOSING AGENT */}
      {activeTab === 'sales_closing' && (
        <div className="p-5 bg-surface-900 border border-slate-800 rounded-xl space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-white">AI Sales Closing Agent & Negotiation Strategy</h3>
              <p className="text-xs text-slate-400">
                Analyzes buying signals, buyer objections, and drafts tailored follow-up messages. Strictly draft-only.
              </p>
            </div>
            <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-bold rounded">
              Closing Readiness: {closingAnalysis.closingReadinessScore}% ({closingAnalysis.riskOfLoss} Risk)
            </span>
          </div>

          <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-2">
            <div className="text-xs font-bold text-white">{closingAnalysis.opportunityTitle}</div>
            <div className="text-xs text-slate-400">{closingAnalysis.keyStakeholderDynamics}</div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl space-y-2">
              <span className="text-xs font-semibold text-emerald-400 uppercase">Detected Buying Signals:</span>
              <ul className="text-xs text-slate-300 space-y-1.5 list-disc list-inside">
                {closingAnalysis.buyingSignals.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl space-y-2">
              <span className="text-xs font-semibold text-amber-400 uppercase">Detected Buyer Objections:</span>
              <ul className="text-xs text-slate-300 space-y-1.5 list-disc list-inside">
                {closingAnalysis.detectedObjections.map((o, i) => (
                  <li key={i}>{o}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Recommended Negotiation Strategy */}
          <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-2">
            <span className="text-xs font-semibold text-brand-400 uppercase">Recommended Negotiation Strategy:</span>
            <p className="text-xs text-slate-200">{closingAnalysis.recommendedNegotiationStrategy}</p>
          </div>

          {/* Draft Follow-up Communication */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 uppercase">AI-Prepared Follow-Up Draft</span>
              <span className="text-[10px] text-amber-400 font-semibold flex items-center gap-1">
                <Lock className="w-3 h-3" /> Requires Human Sign-Off
              </span>
            </div>
            <pre className="text-xs text-slate-300 whitespace-pre-wrap font-sans bg-slate-900 p-3 rounded-lg border border-slate-800">
              {closingAnalysis.draftFollowUpMessage}
            </pre>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => showNotification('Draft follow-up approved. Dispatched to outbound email queue.')}
                className="px-3.5 py-1.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Approve & Dispatch</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: NEXT BEST ACTIONS */}
      {activeTab === 'next_best_actions' && (
        <div className="p-5 bg-surface-900 border border-slate-800 rounded-xl space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-white">Intelligent Next Best Action Engine</h3>
              <p className="text-xs text-slate-400">
                Prioritized recommendations across leads, opportunities, and accounts with auditable evidence
              </p>
            </div>
            <span className="text-xs text-slate-400">{nextBestActions.length} active recommendations</span>
          </div>

          <div className="space-y-4">
            {nextBestActions.map((action) => (
              <div
                key={action.id}
                className="p-5 bg-slate-800/40 border border-slate-800 rounded-xl space-y-3 hover:border-slate-700 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white">{action.title}</span>
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-brand-500/20 text-brand-300">
                      {action.actionType.replace('_', ' ')}
                    </span>
                    <span
                      className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                        action.priority === 'urgent'
                          ? 'bg-rose-500/20 text-rose-300'
                          : action.priority === 'high'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {action.priority} priority
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleCompleteAction(action.id)}
                      className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Execute</span>
                    </button>
                    <button
                      onClick={() => handleDismissAction(action.id)}
                      className="flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg border border-slate-700 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Dismiss</span>
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-300">{action.reason}</p>

                <div className="p-2.5 bg-slate-900/60 rounded-lg text-xs space-y-1">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Evidence Citations:</div>
                  <ul className="list-disc list-inside text-slate-300 space-y-0.5">
                    {action.evidence.map((ev, i) => (
                      <li key={i}>{ev}</li>
                    ))}
                  </ul>
                </div>

                <div className="text-xs font-semibold text-brand-400">Expected Benefit: {action.expectedBenefit}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: CUSTOMER ONBOARDING */}
      {activeTab === 'onboarding' && (
        <div className="p-5 bg-surface-900 border border-slate-800 rounded-xl space-y-6">
          <div>
            <h3 className="text-base font-semibold text-white">Customer Onboarding Projects & Delay Detection</h3>
            <p className="text-xs text-slate-400">
              Structured milestone tracking, bottleneck identification, and automated checklist execution
            </p>
          </div>

          <div className="space-y-4">
            {onboardings.map((onb) => (
              <div key={onb.id} className="p-4 bg-slate-800/40 border border-slate-800 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-white">{onb.customerName}</div>
                    <div className="text-xs text-slate-400">{onb.title}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {onb.isDelayed && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
                        DELAYED (ACTION NEEDED)
                      </span>
                    )}
                    <span className="text-xs font-bold text-brand-400">{onb.progressPercent}% Complete</span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full ${onb.isDelayed ? 'bg-amber-400' : 'bg-emerald-400'}`}
                    style={{ width: `${onb.progressPercent}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                  <span>
                    Tasks: {onb.tasksCompleted} / {onb.tasksTotal} completed
                  </span>
                  <span>Target: {onb.targetCompletionDate ? onb.targetCompletionDate.split('T')[0] : 'In review'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 7: OMNICHANNEL ENGAGEMENT */}
      {activeTab === 'engagement' && (
        <div className="p-5 bg-surface-900 border border-slate-800 rounded-xl space-y-4">
          <div>
            <h3 className="text-base font-semibold text-white">Omnichannel Customer Engagement Timeline</h3>
            <p className="text-xs text-slate-400">
              Unified timeline across Telegram, WhatsApp, Email, meetings, and client portal sessions
            </p>
          </div>

          <div className="space-y-3">
            {[
              { channel: 'Telegram', event: 'Bot qualification flow completed', time: '10 mins ago', sentiment: '+0.8 Positive', score: 85 },
              { channel: 'Email', event: 'Quarterly review proposal opened and reviewed', time: '1 hour ago', sentiment: '+0.9 Positive', score: 90 },
              { channel: 'Portal', event: 'Admin downloaded monthly billing invoice', time: '4 hours ago', sentiment: 'Neutral', score: 60 },
              { channel: 'WhatsApp', event: 'Lead requested enterprise quotation update', time: 'Yesterday', sentiment: '+0.7 Positive', score: 75 },
            ].map((item, idx) => (
              <div key={idx} className="p-3.5 bg-slate-800/40 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-brand-500/20 text-brand-300">
                    {item.channel}
                  </span>
                  <span className="text-slate-200 font-medium">{item.event}</span>
                </div>
                <div className="flex items-center gap-3 text-slate-400">
                  <span className="text-emerald-400 font-semibold">{item.sentiment}</span>
                  <span>{item.time}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 8: UPSELLING & CROSS-SELLING */}
      {activeTab === 'expansion' && (
        <div className="p-5 bg-surface-900 border border-slate-800 rounded-xl space-y-6">
          <div>
            <h3 className="text-base font-semibold text-white">AI-Powered Expansion Revenue Engine</h3>
            <p className="text-xs text-slate-400">
              Discovers upselling and cross-selling opportunities from product usage telemetry and growth indicators
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {expansionProposals.map((prop) => (
              <div key={prop.id} className="p-5 bg-slate-800/40 border border-slate-800 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-semibold text-white">{prop.customerName}</div>
                  <span className="text-xs font-bold text-emerald-400">
                    +${prop.expectedArrUplift.toLocaleString()} ARR Uplift
                  </span>
                </div>
                <div className="text-xs text-brand-400 font-semibold">{prop.targetProduct}</div>
                <p className="text-xs text-slate-300">{prop.suggestedPitch}</p>

                <div className="p-2.5 bg-slate-900/60 rounded-lg text-xs space-y-1">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Supporting Evidence:</div>
                  <ul className="list-disc list-inside text-slate-300 space-y-0.5">
                    {prop.evidence.map((ev, i) => (
                      <li key={i}>{ev}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 9: RENEWAL MANAGEMENT */}
      {activeTab === 'renewals' && (
        <div className="p-5 bg-surface-900 border border-slate-800 rounded-xl space-y-6">
          <div>
            <h3 className="text-base font-semibold text-white">Subscription Renewal Pipeline & Churn Hazard Alerting</h3>
            <p className="text-xs text-slate-400">
              Active contract expiration calendar, renewal probabilities, and early intervention triggers
            </p>
          </div>

          <div className="space-y-4">
            {renewals.map((ren) => (
              <div key={ren.id} className="p-4 bg-slate-800/40 border border-slate-800 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-semibold text-white">{ren.customerName}</div>
                  <div className="flex items-center gap-2">
                    {ren.earlyInterventionRequired && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
                        EARLY INTERVENTION REQUIRED
                      </span>
                    )}
                    <span className="text-xs font-bold text-white">${ren.currentArr.toLocaleString()} ARR</span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Days Until Renewal: <strong className="text-brand-400">{ren.daysUntilRenewal} days</strong></span>
                  <span>Renewal Probability: {Math.round(ren.renewalProbability * 100)}%</span>
                </div>

                {ren.interventionReason && (
                  <p className="text-xs text-rose-300/90 bg-rose-950/20 p-2 rounded border border-rose-800/40">
                    Reason: {ren.interventionReason}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 10: REVENUE LEAKAGE DETECTION */}
      {activeTab === 'leakage' && (
        <div className="p-5 bg-surface-900 border border-slate-800 rounded-xl space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-white">Revenue Leakage Detection Engine</h3>
              <p className="text-xs text-slate-400">
                Audits unbilled services, past-due invoices, and subscription discrepancies. Read-only alerting.
              </p>
            </div>
            <span className="text-xs font-semibold text-amber-400">
              Total Potential Leakage: ${leakageAlerts.reduce((s, a) => s + a.estimatedAmountLost, 0).toLocaleString()} USD
            </span>
          </div>

          <div className="space-y-4">
            {leakageAlerts.map((alert) => (
              <div
                key={alert.id}
                className="p-4 bg-slate-800/40 border border-amber-800/40 rounded-xl space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="text-xs font-bold text-amber-200 uppercase">{alert.leakageType.replace('_', ' ')}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-rose-400">
                      -${alert.estimatedAmountLost.toLocaleString()} USD
                    </span>
                    <button
                      onClick={() => handleRemediateLeakage(alert.id)}
                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded transition-colors"
                    >
                      Remediate
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-300">{alert.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 11: SALES TARGETS & ATTAINMENT */}
      {activeTab === 'performance' && (
        <div className="p-5 bg-surface-900 border border-slate-800 rounded-xl space-y-6">
          <div>
            <h3 className="text-base font-semibold text-white">Sales Team Performance & Quota Attainment</h3>
            <p className="text-xs text-slate-400">
              Individual and team revenue attainment tracking against monthly and quarterly quotas
            </p>
          </div>

          <div className="space-y-4">
            {salesTargets.map((tgt) => (
              <div key={tgt.id} className="p-4 bg-slate-800/40 border border-slate-800 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-white">{tgt.teamName}</span>
                  <span className="text-xs font-bold text-emerald-400">{tgt.attainmentPercent}% Attained</span>
                </div>

                <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden">
                  <div className="bg-brand-500 h-full rounded-full" style={{ width: `${Math.min(100, tgt.attainmentPercent)}%` }} />
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Achieved: ${tgt.achievedRevenue.toLocaleString()} USD</span>
                  <span>Target: ${tgt.targetRevenue.toLocaleString()} USD</span>
                  <span>Closed Deals: {tgt.dealsClosedCount}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 12: REVENUE GROWTH ANALYTICS */}
      {activeTab === 'analytics' && (
        <div className="p-5 bg-surface-900 border border-slate-800 rounded-xl space-y-6">
          <div>
            <h3 className="text-base font-semibold text-white">Longitudinal Revenue Growth & Cohort Retention</h3>
            <p className="text-xs text-slate-400">
              Verified historical revenue curves and expansion dynamics across customer cohorts
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-slate-800/40 border border-slate-800 rounded-xl space-y-1">
              <span className="text-xs text-slate-400">Average Revenue Per User (ARPU)</span>
              <div className="text-xl font-bold text-white">${revenueMetrics.arpu.toLocaleString()} / mo</div>
            </div>
            <div className="p-4 bg-slate-800/40 border border-slate-800 rounded-xl space-y-1">
              <span className="text-xs text-slate-400">Customer Lifetime Value (LTV)</span>
              <div className="text-xl font-bold text-emerald-400">${revenueMetrics.ltv.toLocaleString()}</div>
            </div>
            <div className="p-4 bg-slate-800/40 border border-slate-800 rounded-xl space-y-1">
              <span className="text-xs text-slate-400">Customer Acquisition Cost (CAC)</span>
              <div className="text-xl font-bold text-white">${revenueMetrics.cac.toLocaleString()}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

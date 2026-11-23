// ============================================================================
// FLOWREACH AI – PHASE 9: ENTERPRISE BUSINESS INTELLIGENCE & ANALYTICS TYPES
// ============================================================================

export type AnalyticsPeriodType = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'custom';

export type MetricCategory =
  | 'executive'
  | 'sales'
  | 'marketing'
  | 'cs'
  | 'finance'
  | 'ai'
  | 'productivity'
  | 'custom';

export type MetricFormulaType = 'standard' | 'ratio' | 'percentage' | 'sum' | 'average' | 'count';

export type MetricUnit = 'currency' | 'count' | 'percentage' | 'days' | 'score' | 'ratio' | 'tokens' | 'usd';

export type AttributionModelType = 'first_touch' | 'last_touch' | 'linear' | 'time_decay' | 'u_shaped';

export type DataQualityStatus = 'healthy' | 'warning' | 'critical';

export type ForecastTrendType = 'increasing' | 'decreasing' | 'stable';

export type ReportChartType = 'bar' | 'line' | 'pie' | 'table' | 'funnel' | 'metric_card';

export interface AnalyticsDateRangeFilter {
  startDate?: string; // ISO date string or YYYY-MM-DD
  endDate?: string;
  periodType?: AnalyticsPeriodType;
  compareWithPrevious?: boolean;
}

export interface AnalyticsKpiCard {
  key: string;
  name: string;
  category: MetricCategory;
  currentValue: number;
  previousValue?: number;
  changePercentage?: number;
  trend: 'up' | 'down' | 'flat';
  unit: MetricUnit;
  targetValue?: number;
  warningThreshold?: number;
  criticalThreshold?: number;
  status: 'healthy' | 'warning' | 'critical' | 'neutral';
  explanation?: string;
}

export interface AnalyticsTimeSeriesPoint {
  date: string;
  value: number;
  previousValue?: number;
  label?: string;
  confidenceLower?: number;
  confidenceUpper?: number;
}

export interface AnalyticsFunnelStage {
  stageId: string;
  stageName: string;
  order: number;
  count: number;
  totalValue: number;
  conversionRate: number; // percentage from previous stage
  dropoffRate: number; // percentage dropped
  averageDaysInStage: number;
}

export interface RepProductivityMetric {
  userId: string;
  userName: string;
  userEmail: string;
  dealsClosedWon: number;
  revenueGenerated: number;
  winRate: number;
  averageDealSize: number;
  averageCycleDays: number;
  activeOpportunitiesCount: number;
  pipelineValue: number;
  tasksCompleted: number;
  taskSlaComplianceRate: number;
}

export interface AttributionChannelMetric {
  channel: string; // 'email', 'telegram', 'whatsapp', 'linkedin', 'direct'
  firstTouchCount: number;
  lastTouchCount: number;
  linearTouchCredit: number;
  firstTouchRevenue: number;
  lastTouchRevenue: number;
  linearRevenueCredit: number;
}

export interface ExecutiveIntelligenceSummary {
  period: string;
  kpiCards: AnalyticsKpiCard[];
  revenueTrend: AnalyticsTimeSeriesPoint[];
  salesFunnelSummary: {
    totalLeads: number;
    totalDealsWon: number;
    overallConversionRate: number;
    averageSalesCycleDays: number;
  };
  csRetentionSummary: {
    averageHealthScore: number;
    atRiskAccountsCount: number;
    netRetentionRate: number;
    grossChurnRate: number;
  };
  aiOperationsSummary: {
    totalExecutions: number;
    successRate: number;
    totalTokens: number;
    estimatedCostUsd: number;
  };
  aiExecutiveInsight: {
    headline: string;
    keyObservations: string[];
    riskFactors: string[];
    strategicRecommendations: string[];
    confidence: number;
    groundedMetricKeys: string[];
  };
  freshnessTimestamp: string;
}

export interface SalesCrmAnalyticsResult {
  period: string;
  kpis: AnalyticsKpiCard[];
  funnelStages: AnalyticsFunnelStage[];
  conversionBySource: Array<{ source: string; totalLeads: number; wonCount: number; conversionRate: number }>;
  winLossBreakdown: {
    wonCount: number;
    wonRevenue: number;
    lostCount: number;
    lostRevenue: number;
    winRate: number;
    lossReasons: Array<{ reason: string; count: number }>;
  };
  salesVelocity: {
    averageDealSize: number;
    averageCycleDays: number;
    winRate: number;
    pipelineOpportunitiesCount: number;
    pipelineVelocityScore: number;
  };
  repPerformance: RepProductivityMetric[];
}

export interface MarketingCampaignAnalyticsResult {
  period: string;
  kpis: AnalyticsKpiCard[];
  channelPerformance: Array<{
    channel: string;
    sent: number;
    delivered: number;
    opened: number;
    replied: number;
    bounced: number;
    deliveryRate: number;
    replyRate: number;
  }>;
  attributionModelResults: {
    modelUsed: AttributionModelType;
    channels: AttributionChannelMetric[];
  };
  campaignBreakdown: Array<{
    campaignId: string;
    campaignName: string;
    status: string;
    sentCount: number;
    replyRate: number;
    dealsAttributed: number;
    revenueAttributed: number;
  }>;
}

export interface CustomerSuccessAnalyticsResult {
  period: string;
  kpis: AnalyticsKpiCard[];
  healthDistribution: {
    excellent: number;
    healthy: number;
    needsAttention: number;
    atRisk: number;
    critical: number;
    totalActive: number;
  };
  onboardingVelocity: {
    averageDaysToLive: number;
    onboardingCount: number;
    stalledOnboardingsCount: number;
    completedOnboardingsCount: number;
  };
  supportTicketMetrics: {
    totalTickets: number;
    resolvedTickets: number;
    resolutionRate: number;
    slaCompliancePercentage: number;
    averageResolutionHours: number;
  };
  satisfactionScores: {
    averageCsat: number;
    npsScore: number;
    averageCes: number;
    responseCount: number;
  };
  churnRiskRadar: Array<{
    customerId: string;
    customerNumber: string;
    companyName: string;
    healthScore: number;
    healthClassification: string;
    mrr: number;
    primaryRiskFactor: string;
  }>;
}

export interface FinancialIntelligenceResult {
  period: string;
  currency: string;
  kpis: AnalyticsKpiCard[];
  confirmedRevenue: {
    totalRevenue: number;
    cashCollected: number;
    pendingInvoiceValue: number;
    mrr: number;
    arr: number;
  };
  pipelineExposure: {
    unweightedPipeline: number;
    weightedPipeline: number;
    activeQuotesValue: number;
  };
  currencyConversionAudit: Array<{
    originalCurrency: string;
    exchangeRateUsed: number;
    convertedUsdTotal: number;
    timestamp: string;
  }>;
  revenueByProductTier: Array<{ tierOrProduct: string; revenue: number; percentage: number }>;
}

export interface AiOperationsAnalyticsResult {
  period: string;
  kpis: AnalyticsKpiCard[];
  executionBreakdown: {
    totalExecutions: number;
    successfulExecutions: number;
    failedExecutions: number;
    successRate: number;
    averageDurationSeconds: number;
  };
  modelTokenUsage: Array<{
    modelName: string;
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
    costUsd: number;
  }>;
  workflowAutomationMetrics: {
    activeWorkflows: number;
    totalWorkflowRuns: number;
    workflowSuccessRate: number;
    approvalsRequested: number;
    approvalsGranted: number;
    approvalRate: number;
  };
}

export interface PredictiveForecastingResult {
  metricKey: string;
  metricName: string;
  historicalPeriodCount: number;
  isDataSufficient: boolean;
  minPeriodsRequired: number;
  trend: ForecastTrendType;
  slope: number;
  rSquared: number;
  historicalPoints: AnalyticsTimeSeriesPoint[];
  forecastPoints: AnalyticsTimeSeriesPoint[];
  methodologyNote: string;
  disclaimer: string;
}

export interface AiBiAnalystQueryPayload {
  question: string;
  filters?: {
    startDate?: string;
    endDate?: string;
    category?: MetricCategory;
  };
}

export interface AiBiAnalystQueryResult {
  question: string;
  detectedIntent: string;
  confidenceScore: number;
  isSafe: boolean;
  flaggedReason?: string;
  resolvedMetrics: string[];
  appliedFilters: Record<string, any>;
  summary: string;
  dataPoints: Array<{ key: string; label: string; value: number | string; unit?: string }>;
  groundedFacts: string[];
  dataFreshness: string;
  latencyMs: number;
}

export interface ReportDefinitionDto {
  id?: string;
  name: string;
  description?: string;
  category: MetricCategory;
  dimensions: string[];
  metrics: string[];
  filters?: Record<string, any>;
  chartType: ReportChartType;
  isDefault?: boolean;
}

export interface ReportScheduleDto {
  id?: string;
  reportDefinitionId: string;
  frequency: 'daily' | 'weekly' | 'monthly';
  recipients: string[];
  format: 'csv' | 'json' | 'pdf_summary';
  isActive?: boolean;
}

export interface DataQualityCheckItem {
  id: string;
  entityType: string;
  checkType: 'missing_values' | 'orphaned_records' | 'freshness_lag' | 'calculation_mismatch' | 'currency_anomaly';
  status: DataQualityStatus;
  issuesCount: number;
  message: string;
  details: Record<string, any>;
  checkedAt: string;
}

export interface DataQualitySummaryResult {
  overallStatus: DataQualityStatus;
  healthyChecks: number;
  warningChecks: number;
  criticalChecks: number;
  totalChecks: number;
  freshnessLagMinutes: number;
  checks: DataQualityCheckItem[];
  inspectedAt: string;
}

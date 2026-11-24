/**
 * FLOWREACH AI — ENTERPRISE AI INTELLIGENCE & DECISION SUPPORT TYPES
 * Phase 15: Enterprise AI Intelligence, Predictive Analytics & Autonomous Agents
 */

export type AutonomyLevel = 0 | 1 | 2 | 3 | 4;

export type InsightDomain =
  | 'sales'
  | 'marketing'
  | 'customers'
  | 'operations'
  | 'executive';

export type RecommendationRisk = 'low' | 'medium' | 'high' | 'critical';

export type RecommendationStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'executed'
  | 'expired';

export type PredictionType =
  | 'conversion_probability'
  | 'deal_win_probability'
  | 'churn_risk'
  | 'expected_ltv'
  | 'response_likelihood';

export type ForecastType =
  | 'monthly'
  | 'quarterly'
  | 'annual'
  | 'pipeline_velocity';

export type AnomalyDomain =
  | 'sales'
  | 'marketing'
  | 'customers'
  | 'ai_operations'
  | 'platform';

export type AnomalySeverity = 'info' | 'warning' | 'critical';

export interface AiInsightDto {
  id: string;
  organisationId: string;
  domain: InsightDomain;
  title: string;
  summary: string;
  metrics: Record<string, any>;
  trendDirection: 'positive' | 'negative' | 'neutral' | 'volatile';
  confidenceScore: number;
  supportingEvidence: string[];
  isActionable: boolean;
  createdAt: string;
}

export interface AiRecommendationDto {
  id: string;
  organisationId: string;
  businessArea: string;
  title: string;
  problemStatement: string;
  recommendedAction: string;
  expectedBenefit: string;
  estimatedCost?: number;
  riskLevel: RecommendationRisk;
  confidenceScore: number;
  approvalRequired: boolean;
  status: RecommendationStatus;
  approvedById?: string;
  approvedAt?: string;
  executedAt?: string;
  actualOutcome?: string;
  expiresAt?: string;
  createdAt: string;
  evidences?: {
    id: string;
    evidenceType: string;
    sourceEntityId?: string;
    metricName: string;
    metricValue: string;
    description: string;
  }[];
}

export interface AiPredictionDto {
  id: string;
  targetEntityType: string;
  targetEntityId: string;
  predictionType: PredictionType;
  predictedValue: string;
  probabilityScore: number;
  confidenceIntervalLower?: number;
  confidenceIntervalUpper?: number;
  contributingFactors: { factor: string; weight: number; description?: string }[];
  dataQualityScore: number;
  modelVersion: string;
  createdAt: string;
}

export interface AiForecastSummaryDto {
  id: string;
  forecastType: ForecastType;
  periodStart: string;
  periodEnd: string;
  conservativeValue: number;
  expectedValue: number;
  optimisticValue: number;
  confidenceLevel: number;
  modelMethod: string;
  historicalAccuracyScore?: number;
  breakdowns: {
    dimensionType: string;
    dimensionKey: string;
    projectedRevenue: number;
    projectedDealsCount: number;
    shortfallRiskScore: number;
  }[];
}

export interface AiAutonomyPolicyDto {
  id: string;
  organisationId: string;
  agentCode: string;
  autonomyLevel: AutonomyLevel;
  allowedAutonomousActions: string[];
  spendingLimitPerDayUsd: number;
  currentDaySpentUsd: number;
  requiresHumanOverrideFor: string[];
  isEnabled: boolean;
  updatedAt: string;
}

export interface AiAnomalyEventDto {
  id: string;
  domain: AnomalyDomain;
  severity: AnomalySeverity;
  title: string;
  description: string;
  baselineValue: number;
  anomalyValue: number;
  deviationPercentage: number;
  diagnosticSuggestions: string[];
  status: 'detected' | 'investigating' | 'resolved' | 'false_positive';
  detectedAt: string;
}

export interface AiAgentPerformanceSummaryDto {
  agentCode: string;
  agentName: string;
  tasksCompleted: number;
  successRate: number;
  avgLatencyMs: number;
  totalCostUsd: number;
  tokensConsumed: number;
  humanApprovalRate: number;
  acceptanceRate: number;
  autonomyLevel: AutonomyLevel;
}

export interface AiModelRegistryDto {
  id: string;
  provider: string;
  modelIdentifier: string;
  displayName: string;
  taskCategory: string;
  costPerInputToken: number;
  costPerOutputToken: number;
  maxContextWindow: number;
  isActive: boolean;
  isDefault: boolean;
}

export interface AiExecutiveChatRequestDto {
  question: string;
  domainContext?: InsightDomain;
  includeEvidence?: boolean;
}

export interface AiExecutiveChatResponseDto {
  answer: string;
  domainIdentified: InsightDomain;
  confidenceScore: number;
  supportingMetrics: Record<string, any>;
  evidenceCitations: string[];
  recommendedActions: {
    id: string;
    title: string;
    action: string;
    riskLevel: RecommendationRisk;
  }[];
  uncertaintyNotes?: string;
  dataFreshness: string;
}

// ============================================================================
// FLOWREACH AI – PHASE 9: ENTERPRISE BUSINESS INTELLIGENCE & ANALYTICS CONSTANTS
// ============================================================================

import { MetricCategory, MetricUnit } from '../types/analytics.types';

export interface StandardMetricMetadata {
  key: string;
  name: string;
  category: MetricCategory;
  unit: MetricUnit;
  description: string;
  formula: string;
  warningThreshold?: number;
  criticalThreshold?: number;
  directionIsGood: 'higher' | 'lower';
}

export const STANDARD_METRICS: Record<string, StandardMetricMetadata> = {
  // Executive
  TOTAL_REVENUE: {
    key: 'TOTAL_REVENUE',
    name: 'Total Confirmed Revenue',
    category: 'executive',
    unit: 'usd',
    description: 'Sum of all verified collected customer payments and active contracted value',
    formula: 'SUM(confirmed_revenue)',
    directionIsGood: 'higher',
  },
  ARR: {
    key: 'ARR',
    name: 'Annual Recurring Revenue',
    category: 'executive',
    unit: 'usd',
    description: 'Normalized annual subscription recurring value across active accounts',
    formula: 'SUM(active_customer_accounts.arr)',
    directionIsGood: 'higher',
  },
  MRR: {
    key: 'MRR',
    name: 'Monthly Recurring Revenue',
    category: 'executive',
    unit: 'usd',
    description: 'Normalized monthly subscription recurring value across active accounts',
    formula: 'SUM(active_customer_accounts.mrr)',
    directionIsGood: 'higher',
  },
  PIPELINE_VALUE: {
    key: 'PIPELINE_VALUE',
    name: 'Unweighted Pipeline Value',
    category: 'sales',
    unit: 'usd',
    description: 'Sum of monetary value for all open pipeline opportunities',
    formula: 'SUM(open_opportunities.value)',
    directionIsGood: 'higher',
  },
  WEIGHTED_PIPELINE: {
    key: 'WEIGHTED_PIPELINE',
    name: 'Weighted Pipeline Value',
    category: 'sales',
    unit: 'usd',
    description: 'Probability-weighted pipeline expected value',
    formula: 'SUM(open_opportunities.value * probability / 100)',
    directionIsGood: 'higher',
  },
  WIN_RATE: {
    key: 'WIN_RATE',
    name: 'Sales Win Rate',
    category: 'sales',
    unit: 'percentage',
    description: 'Percentage of closed opportunities marked as Won',
    formula: '(won_opportunities / (won_opportunities + lost_opportunities)) * 100',
    warningThreshold: 20,
    criticalThreshold: 10,
    directionIsGood: 'higher',
  },
  AVG_DEAL_SIZE: {
    key: 'AVG_DEAL_SIZE',
    name: 'Average Deal Size',
    category: 'sales',
    unit: 'usd',
    description: 'Average value of won deals',
    formula: 'total_won_revenue / won_opportunities_count',
    directionIsGood: 'higher',
  },
  AVG_SALES_CYCLE: {
    key: 'AVG_SALES_CYCLE',
    name: 'Average Sales Cycle Days',
    category: 'sales',
    unit: 'days',
    description: 'Mean elapsed days from opportunity creation to deal closed-won',
    formula: 'AVG(closed_at - created_at)',
    warningThreshold: 45,
    criticalThreshold: 90,
    directionIsGood: 'lower',
  },

  // Marketing & Outreach
  DELIVERY_RATE: {
    key: 'DELIVERY_RATE',
    name: 'Message Delivery Rate',
    category: 'marketing',
    unit: 'percentage',
    description: 'Percentage of dispatched outreach messages confirmed delivered',
    formula: '(delivered_messages / sent_messages) * 100',
    warningThreshold: 90,
    criticalThreshold: 80,
    directionIsGood: 'higher',
  },
  REPLY_RATE: {
    key: 'REPLY_RATE',
    name: 'Outreach Reply Rate',
    category: 'marketing',
    unit: 'percentage',
    description: 'Percentage of delivered outreach messages that received prospect replies',
    formula: '(replied_messages / delivered_messages) * 100',
    warningThreshold: 5,
    criticalThreshold: 2,
    directionIsGood: 'higher',
  },

  // Customer Success & Retention
  AVG_HEALTH_SCORE: {
    key: 'AVG_HEALTH_SCORE',
    name: 'Average Customer Health Score',
    category: 'cs',
    unit: 'score',
    description: 'Mean health score (0-100) across all active customer accounts',
    formula: 'AVG(customer_accounts.health_score)',
    warningThreshold: 70,
    criticalThreshold: 50,
    directionIsGood: 'higher',
  },
  AT_RISK_ACCOUNTS_COUNT: {
    key: 'AT_RISK_ACCOUNTS_COUNT',
    name: 'At-Risk Accounts Count',
    category: 'cs',
    unit: 'count',
    description: 'Number of customer accounts with health classification at_risk or critical',
    formula: 'COUNT(customer_accounts WHERE health_classification IN ("at_risk", "critical"))',
    warningThreshold: 5,
    criticalThreshold: 15,
    directionIsGood: 'lower',
  },
  GROSS_CHURN_RATE: {
    key: 'GROSS_CHURN_RATE',
    name: 'Gross Revenue Churn Rate',
    category: 'cs',
    unit: 'percentage',
    description: 'Percentage of recurring revenue lost to churn over the period',
    formula: '(churned_mrr / starting_mrr) * 100',
    warningThreshold: 3,
    criticalThreshold: 7,
    directionIsGood: 'lower',
  },
  SLA_COMPLIANCE_RATE: {
    key: 'SLA_COMPLIANCE_RATE',
    name: 'Support SLA Compliance Rate',
    category: 'cs',
    unit: 'percentage',
    description: 'Percentage of support tickets resolved within SLA target threshold',
    formula: '(resolved_within_sla / total_resolved_tickets) * 100',
    warningThreshold: 90,
    criticalThreshold: 80,
    directionIsGood: 'higher',
  },

  // AI & Operations
  AI_EXECUTION_SUCCESS_RATE: {
    key: 'AI_EXECUTION_SUCCESS_RATE',
    name: 'AI Agent Success Rate',
    category: 'ai',
    unit: 'percentage',
    description: 'Percentage of autonomous agent and workflow runs completed successfully',
    formula: '(successful_runs / total_runs) * 100',
    warningThreshold: 95,
    criticalThreshold: 90,
    directionIsGood: 'higher',
  },
  AI_TOTAL_TOKENS: {
    key: 'AI_TOTAL_TOKENS',
    name: 'Total AI Tokens Consumed',
    category: 'ai',
    unit: 'tokens',
    description: 'Total prompt and completion tokens consumed across all AI models',
    formula: 'SUM(prompt_tokens + completion_tokens)',
    directionIsGood: 'lower',
  },
  AI_ESTIMATED_COST: {
    key: 'AI_ESTIMATED_COST',
    name: 'Estimated AI Model Cost',
    category: 'ai',
    unit: 'usd',
    description: 'Audited financial cost in USD calculated from model-specific token pricing',
    formula: 'SUM(model_pricing * tokens)',
    directionIsGood: 'lower',
  },
};

// Model cost rates per 1k tokens in USD for auditing
export const MODEL_PRICING_PER_1K_TOKENS: Record<string, { prompt: number; completion: number }> = {
  'gpt-4o': { prompt: 0.005, completion: 0.015 },
  'gpt-4o-mini': { prompt: 0.00015, completion: 0.0006 },
  'gpt-4-turbo': { prompt: 0.01, completion: 0.03 },
  'gpt-3.5-turbo': { prompt: 0.0005, completion: 0.0015 },
  default: { prompt: 0.002, completion: 0.006 },
};

// Default exchange rates to USD for multi-currency conversion audits
export const DEFAULT_EXCHANGE_RATES_TO_USD: Record<string, number> = {
  USD: 1.0,
  EUR: 1.08,
  GBP: 1.28,
  NGN: 0.00065, // ~1,538 NGN per USD
  CAD: 0.74,
  AUD: 0.66,
};

// Event Types for Analytics Event Ledger
export const ANALYTICS_EVENT_TYPES = {
  LEAD_CREATED: 'lead.created',
  LEAD_QUALIFIED: 'lead.qualified',
  LEAD_CONVERTED: 'lead.converted',
  OPPORTUNITY_CREATED: 'opportunity.created',
  OPPORTUNITY_STAGE_CHANGED: 'opportunity.stage_changed',
  OPPORTUNITY_WON: 'opportunity.won',
  OPPORTUNITY_LOST: 'opportunity.lost',
  OUTREACH_SENT: 'outreach.sent',
  OUTREACH_DELIVERED: 'outreach.delivered',
  OUTREACH_OPENED: 'outreach.opened',
  OUTREACH_REPLIED: 'outreach.replied',
  OUTREACH_BOUNCED: 'outreach.bounced',
  CUSTOMER_ONBOARDED: 'customer.onboarded',
  CUSTOMER_CHURNED: 'customer.churned',
  TICKET_CREATED: 'ticket.created',
  TICKET_RESOLVED: 'ticket.resolved',
  AI_EXECUTION_COMPLETED: 'ai.execution_completed',
  AI_EXECUTION_FAILED: 'ai.execution_failed',
  APPROVAL_GRANTED: 'approval.granted',
  APPROVAL_REJECTED: 'approval.rejected',
  REVENUE_CONFIRMED: 'financial.revenue_confirmed',
} as const;

// Default standard report definitions
export const DEFAULT_REPORT_DEFINITIONS = [
  {
    name: 'Executive 360 Performance',
    category: 'executive' as MetricCategory,
    chartType: 'metric_card' as const,
    dimensions: ['month'],
    metrics: ['TOTAL_REVENUE', 'ARR', 'WIN_RATE', 'AVG_HEALTH_SCORE'],
    isDefault: true,
  },
  {
    name: 'Sales Funnel Progression & Conversion',
    category: 'sales' as MetricCategory,
    chartType: 'funnel' as const,
    dimensions: ['stage'],
    metrics: ['deal_count', 'deal_value', 'conversion_rate'],
    isDefault: true,
  },
  {
    name: 'Multichannel Outreach Attribution',
    category: 'marketing' as MetricCategory,
    chartType: 'bar' as const,
    dimensions: ['channel'],
    metrics: ['sent', 'delivered', 'replied', 'attributed_revenue'],
    isDefault: true,
  },
  {
    name: 'Customer Success Health Distribution',
    category: 'cs' as MetricCategory,
    chartType: 'pie' as const,
    dimensions: ['health_classification'],
    metrics: ['account_count', 'total_mrr'],
    isDefault: true,
  },
  {
    name: 'AI Agent Operations & Cost Audit',
    category: 'ai' as MetricCategory,
    chartType: 'line' as const,
    dimensions: ['model_name', 'day'],
    metrics: ['total_tokens', 'estimated_cost_usd', 'execution_count'],
    isDefault: true,
  },
];

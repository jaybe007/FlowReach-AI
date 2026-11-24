/**
 * FLOWREACH AI — ENTERPRISE AI INTELLIGENCE & DECISION SUPPORT CONSTANTS
 * Phase 15: Enterprise AI Intelligence, Predictive Analytics & Autonomous Agents
 */

export const AUTONOMY_LEVEL_DEFINITIONS = {
  0: {
    level: 0,
    name: 'Observation',
    description: 'AI analyzes data and reports findings; zero autonomous actions allowed.',
    executionMode: 'read_only',
  },
  1: {
    level: 1,
    name: 'Recommendation',
    description: 'AI suggests prioritized actions; requires human to execute manually.',
    executionMode: 'recommendation_only',
  },
  2: {
    level: 2,
    name: 'Approval-Based Execution',
    description: 'AI prepares complete action payload and pauses until explicit human approval.',
    executionMode: 'hitl_approval_required',
  },
  3: {
    level: 3,
    name: 'Limited Autonomous Execution',
    description: 'AI executes predefined low-risk actions within spending limits & rule boundaries.',
    executionMode: 'limited_autonomous',
  },
  4: {
    level: 4,
    name: 'Advanced Supervised Autonomy',
    description: 'AI coordinates multi-agent workflows with continuous monitoring and automated escalation.',
    executionMode: 'supervised_autonomous',
  },
} as const;

export const CRITICAL_ACTIONS_REQUIRING_HUMAN_APPROVAL = [
  'send_sensitive_email',
  'launch_major_campaign',
  'approve_discount',
  'modify_pricing',
  'issue_refund',
  'process_payment',
  'sign_contract',
  'delete_crm_record',
  'alter_security_permissions',
  'modify_billing_subscription',
  'wipe_remote_device',
] as const;

export const SAFE_AUTONOMOUS_ACTIONS = [
  'create_internal_task',
  'generate_executive_summary',
  'tag_lead_category',
  'prepare_draft_report',
  'update_non_critical_metadata',
  'schedule_internal_reminder',
  'enrich_prospect_profile',
] as const;

export const DEFAULT_MODEL_ROUTING_PROFILES = [
  {
    taskCategory: 'reasoning',
    recommendedModel: 'gpt-4o',
    rationale: 'High-capability complex strategic planning, executive decision synthesis, multi-step problem solving.',
  },
  {
    taskCategory: 'classification',
    recommendedModel: 'gpt-4o-mini',
    rationale: 'High-throughput cost-effective categorization, lead status evaluation, sentiment tagging.',
  },
  {
    taskCategory: 'forecasting',
    recommendedModel: 'ensemble_holt_winters_gbm',
    rationale: 'Deterministic statistical time-series regression combined with decision tree gradient boosting.',
  },
  {
    taskCategory: 'embeddings',
    recommendedModel: 'text-embedding-3-small',
    rationale: 'Dense semantic representations for conversational context and memory retrieval.',
  },
  {
    taskCategory: 'anomaly_detection',
    recommendedModel: 'statistical_zscore_isolation_forest',
    rationale: 'Lightweight rolling z-score and statistical boundary deviation with zero API latency.',
  },
] as const;

export const PREDICTION_THRESHOLDS = {
  HIGH_CONVERSION_LEAD_PROBABILITY: 0.75,
  CRITICAL_CHURN_RISK_THRESHOLD: 0.65,
  DEAL_SLIPPAGE_WARNING_DAYS: 14,
  MAX_HOURLY_AI_SPEND_DEFAULT_USD: 10.0,
  ANOMALY_STANDARD_DEVIATION_SIGMA: 2.5,
};

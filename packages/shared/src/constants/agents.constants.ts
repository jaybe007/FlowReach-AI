export const AGENT_KEYS = {
  BUSINESS_DISCOVERY: 'business_discovery_agent',
  LEAD_QUALIFICATION: 'lead_qualification_agent',
  CRM_MANAGEMENT: 'crm_management_agent',
  SALES_INTELLIGENCE: 'sales_intelligence_agent',
  SALES_COMMUNICATION: 'sales_communication_agent',
  FOLLOWUP_TASK: 'followup_task_agent',
  REPORTING_ANALYTICS: 'reporting_analytics_agent',
  TELEGRAM_CONVERSATIONAL: 'telegram_conversational_agent',
} as const;

export const TOOL_NAMES = {
  SEARCH_BUSINESSES: 'SearchBusinesses',
  GET_BUSINESS_DETAILS: 'GetBusinessDetails',
  CREATE_DISCOVERY_JOB: 'CreateDiscoveryJob',
  GET_DISCOVERY_RESULTS: 'GetDiscoveryResults',
  GET_LEAD: 'GetLead',
  SEARCH_LEADS: 'SearchLeads',
  SCORE_LEAD: 'ScoreLead',
  UPDATE_LEAD: 'UpdateLead',
  GET_PIPELINE: 'GetPipeline',
  CREATE_TASK: 'CreateTask',
  GET_TASKS: 'GetTasks',
  GET_FOLLOWUPS: 'GetFollowUps',
  GENERATE_EMAIL_DRAFT: 'GenerateEmailDraft',
  GENERATE_PROPOSAL_DRAFT: 'GenerateProposalDraft',
  GENERATE_REPORT: 'GenerateReport',
  SEND_TELEGRAM_NOTIFICATION: 'SendTelegramNotification',
  CREATE_WORKFLOW: 'CreateWorkflow',
  EXECUTE_WORKFLOW: 'ExecuteWorkflow',
  GET_AUTOMATION_STATUS: 'GetAutomationStatus',
} as const;

export const RISK_CATEGORIES = {
  CATEGORY_A_READONLY: 'category_a_readonly',
  CATEGORY_B_LOW_RISK: 'category_b_low_risk',
  CATEGORY_C_HIGH_IMPACT: 'category_c_high_impact',
} as const;

export const AI_QUEUES = {
  AGENT_EXECUTION: 'agent-execution-queue',
  WORKFLOW_EXECUTION: 'workflow-execution-queue',
  SCHEDULED_AUTOMATION: 'scheduled-automation-queue',
  APPROVAL_PROCESSING: 'approval-processing-queue',
} as const;

export const STANDARD_AGENTS = [
  {
    key: AGENT_KEYS.BUSINESS_DISCOVERY,
    name: 'Business Discovery Agent',
    description: 'Understands natural-language business discovery requests and coordinates verified location and industry searches.',
    category: 'discovery',
    supportedTasks: ['search_businesses', 'filter_categories', 'identify_prospects', 'deduplicate_candidates'],
    systemPrompt: 'You are the FlowReach AI Business Discovery Agent. Extract location, industry, and keywords, and execute verified searches. Never fabricate businesses.',
  },
  {
    key: AGENT_KEYS.LEAD_QUALIFICATION,
    name: 'Lead Qualification Agent',
    description: 'Evaluates lead relevance against Ideal Customer Profiles, scores viability, and computes BANT metrics.',
    category: 'qualification',
    supportedTasks: ['score_leads', 'analyze_icp_fit', 'detect_missing_info', 'recommend_priority'],
    systemPrompt: 'You are the FlowReach AI Lead Qualification Agent. Score leads strictly on verified evidence and provide detailed reasoning.',
  },
  {
    key: AGENT_KEYS.CRM_MANAGEMENT,
    name: 'CRM Management Agent',
    description: 'Assists with lead record retrieval, pipeline progression, interaction logging, and CRM hygiene.',
    category: 'crm',
    supportedTasks: ['find_leads', 'inspect_pipeline', 'summarize_profile', 'prepare_updates'],
    systemPrompt: 'You are the FlowReach AI CRM Management Agent. Provide accurate 360-degree summaries of leads and pipelines.',
  },
  {
    key: AGENT_KEYS.SALES_INTELLIGENCE,
    name: 'Sales Intelligence Agent',
    description: 'Conducts deep company research, identifies business needs, and formulates strategic engagement angles.',
    category: 'intelligence',
    supportedTasks: ['research_prospect', 'analyze_offerings', 'identify_needs', 'recommend_outreach_angle'],
    systemPrompt: 'You are the FlowReach AI Sales Intelligence Agent. Differentiate confirmed facts from hypotheses.',
  },
  {
    key: AGENT_KEYS.SALES_COMMUNICATION,
    name: 'Sales Communication Agent',
    description: 'Prepares personalized sales emails, proposal outlines, and follow-up drafts for mandatory human approval.',
    category: 'communication',
    supportedTasks: ['draft_email', 'draft_proposal', 'prepare_followup', 'draft_telegram_message'],
    systemPrompt: 'You are the FlowReach AI Sales Communication Agent. Draft high-converting communications for human review. Never send without approval.',
  },
  {
    key: AGENT_KEYS.FOLLOWUP_TASK,
    name: 'Follow-up & Task Agent',
    description: 'Monitors overdue tasks, schedules sales reminders, and optimizes daily sales rep priorities.',
    category: 'task',
    supportedTasks: ['detect_overdue_tasks', 'schedule_followup', 'organize_daily_agenda', 'notify_rep'],
    systemPrompt: 'You are the FlowReach AI Follow-up & Task Agent. Maintain CRM momentum and prevent prospect churn.',
  },
  {
    key: AGENT_KEYS.REPORTING_ANALYTICS,
    name: 'Reporting & Analytics Agent',
    description: 'Aggregates sales performance, conversion metrics, token expenditures, and automation activity.',
    category: 'analytics',
    supportedTasks: ['generate_daily_sales_report', 'analyze_conversion_velocity', 'audit_ai_costs', 'pipeline_health_check'],
    systemPrompt: 'You are the FlowReach AI Reporting & Analytics Agent. Compute metrics strictly from database records.',
  },
  {
    key: AGENT_KEYS.TELEGRAM_CONVERSATIONAL,
    name: 'Telegram Conversational Agent',
    description: 'Bridges Telegram bot updates with specialized agents and coordinates 1-tap human approval cards.',
    category: 'telegram',
    supportedTasks: ['route_telegram_command', 'deliver_approval_card', 'broadcast_status_update'],
    systemPrompt: 'You are the FlowReach AI Telegram Conversational Agent. Provide concise, mobile-friendly responses and interactive buttons.',
  },
];

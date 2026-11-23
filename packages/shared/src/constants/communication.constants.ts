export const COMMUNICATION_CHANNELS = {
  EMAIL: 'email',
  WHATSAPP: 'whatsapp',
  TELEGRAM: 'telegram',
} as const;

export const REPLY_INTENTS = {
  INTERESTED: 'interested',
  NOT_INTERESTED: 'not_interested',
  REQUESTING_MORE_INFO: 'requesting_more_info',
  REQUESTING_QUOTATION: 'requesting_quotation',
  REQUESTING_MEETING: 'requesting_meeting',
  NEGOTIATING: 'negotiating',
  FOLLOWUP_REQUIRED: 'follow_up_required',
  OUT_OF_OFFICE: 'out_of_office',
  COMPLAINT: 'complaint',
  UNSUBSCRIBE: 'unsubscribe',
  UNKNOWN: 'unknown',
} as const;

export const COMMUNICATION_QUEUES = {
  OUTREACH: 'communication-outreach-queue',
  INBOUND: 'communication-inbound-queue',
} as const;

export const CAMPAIGN_OBJECTIVES = [
  { key: 'website_development', label: 'Website Development & Redesign' },
  { key: 'web_application', label: 'Custom Web Application Development' },
  { key: 'mobile_app', label: 'Mobile Application Engineering' },
  { key: 'enterprise_software', label: 'Enterprise Software & ERP Solutions' },
  { key: 'crm_solutions', label: 'CRM Implementation & Migration' },
  { key: 'business_automation', label: 'Intelligent Business Automation & Workflows' },
  { key: 'ai_solutions', label: 'AI Agents & LLM Integration' },
  { key: 'cloud_hosting', label: 'Cloud Infrastructure & AWS Managed Services' },
  { key: 'custom_it', label: 'Custom Technology Advisory & Managed IT' },
];

export const STANDARD_CAMPAIGN_STEPS = [
  {
    stepNumber: 1,
    name: 'Tailored Introduction & Service Offering',
    channel: 'email',
    delayDays: 0,
    tone: 'professional',
    subjectTemplate: 'Exploring Strategic Growth for {{businessName}}',
    bodyTemplate: 'Hello {{contactName}},\n\nWe noticed {{businessName}}\'s operational footprint in {{city}} and wanted to share how Cloud Current International helps organizations accelerate growth through tailored digital solutions.\n\nWould you be open to a brief 10-minute exploration call this week?\n\nBest regards,\n{{senderName}}',
  },
  {
    stepNumber: 2,
    name: 'Value Proposition & Industry Pain Points',
    channel: 'email',
    delayDays: 3,
    tone: 'consultative',
    subjectTemplate: 'Accelerating operational efficiency at {{businessName}}',
    bodyTemplate: 'Hi {{contactName}},\n\nFollowing up on my previous note. Many leaders in the {{industry}} sector face challenges scaling customer workflows without ballooning operational overhead.\n\nOur intelligent automation platform delivers up to 40% reduction in lead turnaround times.\n\nLet me know if Tuesday or Thursday morning works for a quick discussion.',
  },
  {
    stepNumber: 3,
    name: 'Case Study & Relevant Deliverable',
    channel: 'whatsapp',
    delayDays: 7,
    tone: 'conversational',
    bodyTemplate: 'Hi {{contactName}}, quick note regarding our recent enterprise deployment that increased conversion velocity by 3x. Thought this might be directly relevant to {{businessName}}! Let me know if you would like me to send the executive brief.',
  },
  {
    stepNumber: 4,
    name: 'Executive Consultation Invitation',
    channel: 'email',
    delayDays: 12,
    tone: 'executive',
    subjectTemplate: 'Executive Consultation for {{businessName}}',
    bodyTemplate: 'Dear {{contactName}},\n\nOur principal architecture team is hosting brief executive consultations for {{industry}} organizations in {{countryCode}} this month to review AI and automation roadmaps.\n\nHere is our direct booking link: {{calendarLink}}.\n\nSincerely,\n{{senderName}}',
  },
  {
    stepNumber: 5,
    name: 'Alternative Channel Pivot (Telegram / WhatsApp)',
    channel: 'telegram',
    delayDays: 18,
    tone: 'professional',
    bodyTemplate: 'Hello {{contactName}}, reaching out here as an alternative channel. We would love to assist {{businessName}} with your upcoming technology initiatives. Best regards from Cloud Current International.',
  },
  {
    stepNumber: 6,
    name: 'Final Follow-up & Professional Sign-off',
    channel: 'email',
    delayDays: 25,
    tone: 'professional',
    subjectTemplate: 'Closing the loop for {{businessName}}',
    bodyTemplate: 'Hi {{contactName}},\n\nI realize you are likely busy, so I will close the loop for now. If your technology priorities evolve later this quarter, please feel free to reach back out.\n\nWishing you and {{businessName}} continued success.\n\nBest,\n{{senderName}}',
  },
];

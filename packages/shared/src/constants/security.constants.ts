import {
  ISecurityComplianceControl,
  ISecurityPolicy,
  ISecurityAiModel,
  ISecurityAiToolPermission,
  SecuritySeverity,
} from '../types/security.types';

export const ACCOUNT_SECURITY_LIMITS = {
  MAX_FAILED_LOGIN_ATTEMPTS: 5,
  LOCKOUT_DURATION_MINUTES: 15,
  PASSWORD_MIN_LENGTH: 8,
  PASSWORD_EXPIRATION_DAYS: 90,
  SESSION_IDLE_TIMEOUT_MINUTES: 60,
  SESSION_MAX_LIFETIME_DAYS: 7,
  TOTP_WINDOW: 1, // +/- 30 seconds
};

export const INCIDENT_SLA_HOURS: Record<SecuritySeverity, number> = {
  critical: 1,   // 1 hour containment SLA
  high: 4,       // 4 hours containment SLA
  medium: 24,    // 24 hours investigation SLA
  low: 72,       // 72 hours SLA
  info: 168,     // 7 days
};

export const DEFAULT_AI_MODELS: Partial<ISecurityAiModel>[] = [
  {
    modelId: 'gpt-4o',
    provider: 'openai',
    version: '2024-08-06',
    intendedPurpose: 'Complex multi-step agent reasoning, contract negotiation strategy, and semantic analytics',
    status: 'approved',
    isFineTuned: false,
    maxContextTokens: 128000,
    promptInjectionDefenseLevel: 'strict',
    costPer1kInputUsd: 0.005,
    costPer1kOutputUsd: 0.015,
  },
  {
    modelId: 'gpt-4o-mini',
    provider: 'openai',
    version: '2024-07-18',
    intendedPurpose: 'High-throughput lead qualification, intent classification, and instant conversational replies',
    status: 'approved',
    isFineTuned: false,
    maxContextTokens: 128000,
    promptInjectionDefenseLevel: 'strict',
    costPer1kInputUsd: 0.00015,
    costPer1kOutputUsd: 0.0006,
  },
  {
    modelId: 'text-embedding-3-small',
    provider: 'openai',
    version: '1',
    intendedPurpose: 'Vector semantic search, deduplication cosine similarity, and knowledge base indexing',
    status: 'approved',
    isFineTuned: false,
    maxContextTokens: 8191,
    promptInjectionDefenseLevel: 'standard',
    costPer1kInputUsd: 0.00002,
    costPer1kOutputUsd: 0,
  },
];

export const APPROVED_AI_MODELS = DEFAULT_AI_MODELS;

export const DEFAULT_AI_TOOL_PERMISSIONS: Partial<ISecurityAiToolPermission>[] = [
  {
    agentRole: 'discovery_agent',
    toolName: 'search_leads',
    isEnabled: true,
    requiresApproval: false,
    maxExecutionsPerHour: 500,
  },
  {
    agentRole: 'crm_agent',
    toolName: 'update_lead_stage',
    isEnabled: true,
    requiresApproval: false,
    maxExecutionsPerHour: 200,
  },
  {
    agentRole: 'deal_strategy_agent',
    toolName: 'generate_proposal',
    isEnabled: true,
    requiresApproval: false,
    maxExecutionsPerHour: 50,
  },
  {
    agentRole: 'deal_strategy_agent',
    toolName: 'execute_deal_discount',
    isEnabled: true,
    requiresApproval: true, // Human approval required for financial discounts
    maxExecutionsPerHour: 10,
    sensitiveResource: 'sales_discounts',
  },
  {
    agentRole: 'cs_agent',
    toolName: 'trigger_refund',
    isEnabled: false, // Disabled by default for automated agents
    requiresApproval: true,
    maxExecutionsPerHour: 5,
    sensitiveResource: 'financial_refunds',
  },
  {
    agentRole: 'bi_analyst',
    toolName: 'query_semantic_metrics',
    isEnabled: true,
    requiresApproval: false,
    maxExecutionsPerHour: 300,
  },
];

export const DEFAULT_SECURITY_POLICIES: Partial<ISecurityPolicy>[] = [
  {
    code: 'SEC-POL-001',
    title: 'Enterprise Information Security Policy',
    category: 'information_security',
    version: '1.0',
    status: 'published',
    owner: 'Cloud Current International Limited CISO',
    content: 'FlowReach AI maintains comprehensive technical and organizational measures to ensure the confidentiality, integrity, and availability of all customer data. Zero raw payment credentials are stored; all communications are encrypted in transit via TLS 1.3 and at rest via AES-256.',
  },
  {
    code: 'SEC-POL-002',
    title: 'Identity, Access Control & Multi-Factor Authentication Policy',
    category: 'access_control',
    version: '1.0',
    status: 'published',
    owner: 'Security Operations',
    content: 'All user accounts are subject to strict role-based access control (RBAC). Passwords must meet complexity requirements and are hashed using bcrypt with salt factor 12. Accounts are throttled upon 5 consecutive failed attempts. Privileged accounts (Platform Super-Admin, Org Owner) require mandatory TOTP MFA.',
  },
  {
    code: 'SEC-POL-003',
    title: 'Global Data Protection, NDPA & GDPR Privacy Policy',
    category: 'data_protection',
    version: '1.0',
    status: 'published',
    owner: 'Data Protection Officer',
    content: 'FlowReach AI enforces data minimization, purpose limitation, and storage limitation. In accordance with the Nigeria Data Protection Act (NDPA) and GDPR, data subjects can exercise their rights of access, correction, restriction, export, and erasure through our formal DSR management workflow.',
  },
  {
    code: 'SEC-POL-004',
    title: 'Security Incident Management & Breach Notification Procedure',
    category: 'incident_response',
    version: '1.0',
    status: 'published',
    owner: 'Incident Response Team',
    content: 'Security incidents are managed through a structured 7-stage lifecycle: Detection, Triage, Investigation, Containment, Eradication, Recovery, and Post-Incident Review. Critical incidents have a 1-hour containment SLA with documented evidence trails.',
  },
  {
    code: 'SEC-POL-005',
    title: 'Responsible AI & Automated Agent Governance Policy',
    category: 'ai_governance',
    version: '1.0',
    status: 'published',
    owner: 'AI Safety & Ethics Committee',
    content: 'AI agents operating within FlowReach AI are strictly sandboxed with immutable tool permission boundaries. Untrusted external inputs are scrubbed for prompt injection attacks. High-impact operations (financial discounts, mass campaigns, refunds) strictly require human-in-the-loop authorization.',
  },
];

export const DEFAULT_COMPLIANCE_CONTROLS: Partial<ISecurityComplianceControl>[] = [
  // ISO/IEC 27001 Controls
  {
    framework: 'ISO_27001',
    controlId: 'A.9.1.1',
    title: 'Access Control Policy',
    description: 'An access control policy shall be established, documented and reviewed based on business and information security requirements.',
    status: 'implemented',
    owner: 'Security Team',
    evidenceNotes: 'Enforced via NestJS RolesGuard, PermissionsGuard, and TenantGuard with bcrypt password hashing and TOTP MFA.',
  },
  {
    framework: 'ISO_27001',
    controlId: 'A.10.1.1',
    title: 'Policy on the Use of Cryptographic Controls',
    description: 'A policy on the use of cryptographic controls for protection of information shall be developed and implemented.',
    status: 'implemented',
    owner: 'Security Team',
    evidenceNotes: 'TLS 1.3 in transit, AES-256 for database storage at rest, HMAC-SHA512 for webhooks.',
  },
  {
    framework: 'ISO_27001',
    controlId: 'A.12.1.2',
    title: 'Change Management',
    description: 'Changes to the organization, business processes, information processing facilities and systems that affect information security shall be controlled.',
    status: 'implemented',
    owner: 'DevOps Lead',
    evidenceNotes: 'Managed via GitHub Actions CI/CD with automated test suites, Prisma migrations, and linting gates.',
  },
  // SOC 2 Trust Services Criteria
  {
    framework: 'SOC_2',
    controlId: 'CC6.1',
    title: 'Logical Access Controls',
    description: 'The entity implements logical access security software, infrastructure, and architectures over protected information assets.',
    status: 'implemented',
    owner: 'Infrastructure Security',
    evidenceNotes: 'Multi-tenant database schema isolation, scoped JWT claims, tenantId query parameter restrictions.',
  },
  {
    framework: 'SOC_2',
    controlId: 'CC6.6',
    title: 'Boundary Protection & Network Security',
    description: 'The entity implements logical boundaries over system components to protect against unauthorized access.',
    status: 'implemented',
    owner: 'DevOps Lead',
    evidenceNotes: 'PostgreSQL and Redis isolated inside private AWS VPC subnets; no public database ingress permitted.',
  },
  {
    framework: 'SOC_2',
    controlId: 'CC7.2',
    title: 'Security Anomaly & Threat Monitoring',
    description: 'The entity monitors system components to detect anomalies, unauthorized changes, and suspicious activities.',
    status: 'implemented',
    owner: 'Security Operations',
    evidenceNotes: 'Implemented via SaasUsageLedger, SecurityEvent, and SecurityAlert threat monitoring service.',
  },
  // GDPR & NDPA Privacy Controls
  {
    framework: 'GDPR',
    controlId: 'ART_17',
    title: 'Right to Erasure (Right to be Forgotten)',
    description: 'The data subject shall have the right to obtain from the controller the erasure of personal data concerning him or her.',
    status: 'implemented',
    owner: 'Data Protection Officer',
    evidenceNotes: 'Operationalized through SecurityDataSubjectRequest service supporting soft/hard deletion workflows.',
  },
  {
    framework: 'NDPA',
    controlId: 'S24_SECURITY',
    title: 'Duty to Implement Appropriate Security Measures',
    description: 'A data controller and data processor shall implement appropriate technical and organizational measures to ensure security, integrity, and confidentiality of personal data.',
    status: 'implemented',
    owner: 'Data Protection Officer',
    evidenceNotes: 'Audited consent tracking in CommunicationConsent table, suppression list enforcement, and sensitive field masking.',
  },
];

export const DEFAULT_ENTERPRISE_POLICIES = DEFAULT_SECURITY_POLICIES;

export const DEFAULT_SUB_PROCESSORS: any[] = [
  {
    vendorName: 'OpenAI, LLC',
    serviceCategory: 'ai_provider',
    dataShared: 'User prompts, CRM lead context for summarization and messaging',
    dpaSigned: true,
    riskLevel: 'medium',
    notes: 'Zero data retention for API customers; models not trained on API inputs.',
  },
  {
    vendorName: 'Amazon Web Services, Inc.',
    serviceCategory: 'cloud_infrastructure',
    dataShared: 'Hosting, PostgreSQL database at rest, Redis cache, encrypted S3 objects',
    dpaSigned: true,
    riskLevel: 'low',
    notes: 'SOC 2 Type II and ISO 27001 certified cloud infrastructure.',
  },
  {
    vendorName: 'Resend Technologies, Inc.',
    serviceCategory: 'email_service',
    dataShared: 'Recipient email addresses, outbound system and campaign notifications',
    dpaSigned: true,
    riskLevel: 'low',
    notes: 'TLS delivery, GDPR and NDPA compliant transactional email gateway.',
  },
  {
    vendorName: 'Meta Platforms Ireland Ltd (WhatsApp Cloud API)',
    serviceCategory: 'whatsapp_provider',
    dataShared: 'Customer mobile numbers, outbound template and conversation messages',
    dpaSigned: true,
    riskLevel: 'medium',
    notes: 'End-to-end encrypted messaging via official Meta Business API.',
  },
  {
    vendorName: 'Stripe, Inc.',
    serviceCategory: 'payment_gateway',
    dataShared: 'Customer billing details, payment tokens (zero raw card data touches FlowReach AI)',
    dpaSigned: true,
    riskLevel: 'low',
    notes: 'PCI-DSS Level 1 Service Provider.',
  },
  {
    vendorName: 'Paystack Payments Limited',
    serviceCategory: 'payment_gateway',
    dataShared: 'African regional payments, customer email, transaction reference',
    dpaSigned: true,
    riskLevel: 'low',
    notes: 'PCI-DSS Level 1 certified African payment infrastructure.',
  },
];

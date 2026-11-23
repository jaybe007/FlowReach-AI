export const DEFAULT_PIPELINE_STAGES = [
  { name: 'New Lead', code: 'new_lead', orderIndex: 0, color: '#64748b', winProbability: 10, isWon: false, isLost: false },
  { name: 'Contacted', code: 'contacted', orderIndex: 1, color: '#3b82f6', winProbability: 25, isWon: false, isLost: false },
  { name: 'Qualified', code: 'qualified', orderIndex: 2, color: '#8b5cf6', winProbability: 40, isWon: false, isLost: false },
  { name: 'Meeting Scheduled', code: 'meeting_scheduled', orderIndex: 3, color: '#06b6d4', winProbability: 60, isWon: false, isLost: false },
  { name: 'Proposal Sent', code: 'proposal_sent', orderIndex: 4, color: '#f59e0b', winProbability: 75, isWon: false, isLost: false },
  { name: 'Negotiation', code: 'negotiation', orderIndex: 5, color: '#ec4899', winProbability: 90, isWon: false, isLost: false },
  { name: 'Won', code: 'won', orderIndex: 6, color: '#10b981', winProbability: 100, isWon: true, isLost: false },
  { name: 'Lost', code: 'lost', orderIndex: 7, color: '#ef4444', winProbability: 0, isWon: false, isLost: true },
];

export const LEAD_SOURCES = [
  'discovery',
  'manual',
  'import',
  'website',
  'referral',
  'event',
  'inbound_chat',
] as const;

export const LEAD_STATUSES = [
  'open',
  'in_progress',
  'won',
  'lost',
  'suppressed',
] as const;

export const LEAD_PRIORITIES = [
  'low',
  'medium',
  'high',
  'urgent',
] as const;

export const SCORE_CLASSIFICATIONS = {
  HIGH: { min: 80, max: 100, label: 'High Priority', code: 'high', color: 'emerald' },
  GOOD: { min: 60, max: 79, label: 'Good Potential', code: 'good', color: 'blue' },
  MODERATE: { min: 40, max: 59, label: 'Moderate Potential', code: 'moderate', color: 'amber' },
  LOW: { min: 0, max: 39, label: 'Low Priority', code: 'low', color: 'slate' },
} as const;

export const TASK_TYPES = [
  { code: 'call', label: 'Phone Call', icon: 'Phone' },
  { code: 'email', label: 'Email Follow-up', icon: 'Mail' },
  { code: 'meeting', label: 'Client Meeting', icon: 'Calendar' },
  { code: 'proposal', label: 'Send Proposal', icon: 'FileText' },
  { code: 'follow_up', label: 'General Follow-up', icon: 'Clock' },
] as const;

export const MESSAGE_TONES = [
  { code: 'formal', label: 'Formal Executive' },
  { code: 'professional', label: 'Professional Business' },
  { code: 'friendly', label: 'Friendly & Warm' },
  { code: 'concise', label: 'Concise & Direct' },
  { code: 'persuasive', label: 'Persuasive Commercial' },
] as const;

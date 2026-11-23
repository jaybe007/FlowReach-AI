export const TELEGRAM_QUEUES = {
  INBOUND: 'telegram.inbound',
  OUTBOUND: 'telegram.outbound',
  NOTIFICATIONS: 'telegram.notifications',
} as const;

export const TELEGRAM_COMMANDS = [
  { command: 'start', description: 'Initialize or link your FlowReach AI account' },
  { command: 'help', description: 'Display available commands and instructions' },
  { command: 'dashboard', description: 'Summary of active organization operations' },
  { command: 'discover', description: 'Start an international business discovery search' },
  { command: 'leads', description: 'View recent leads and qualification scores' },
  { command: 'lead', description: 'View detailed information for a specific lead' },
  { command: 'search', description: 'Search organization CRM records' },
  { command: 'pipeline', description: 'Display sales pipeline and revenue overview' },
  { command: 'tasks', description: 'View assigned pending and in-progress tasks' },
  { command: 'followups', description: 'View upcoming and overdue customer follow-ups' },
  { command: 'notifications', description: 'View recent business notifications' },
  { command: 'organisation', description: 'Display active operating organization' },
  { command: 'switchorg', description: 'Switch between authorized organizations' },
  { command: 'profile', description: 'Display linked user profile details' },
  { command: 'settings', description: 'Configure notification preferences and quiet hours' },
  { command: 'unlink', description: 'Disconnect Telegram account from FlowReach AI' },
] as const;

export const TELEGRAM_RATE_LIMITS = {
  GLOBAL_MAX_PER_SECOND: 28, // Telegram official limit is 30/s
  CHAT_MAX_PER_SECOND: 1,    // Telegram official 1:1 chat limit is 1/s
  GROUP_MAX_PER_MINUTE: 20,  // Telegram official group limit is 20/min
};

export interface ITelegramBot {
  id: string;
  organisationId: string;
  botName: string;
  botUsername: string;
  webhookUrl?: string | null;
  status: 'active' | 'disabled' | 'error';
  lastUpdateAt?: Date | string | null;
  lastError?: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface ITelegramUserLink {
  id: string;
  telegramUserId: string;
  telegramUsername?: string | null;
  telegramFirstName?: string | null;
  telegramLastName?: string | null;
  userId: string;
  isVerified: boolean;
  linkedAt: Date | string;
  lastInteractionAt: Date | string;
  user?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  };
}

export interface ITelegramLinkingToken {
  token: string;
  userId: string;
  expiresAt: Date | string;
  deepLink: string;
}

export interface ITelegramOrganisationContext {
  id: string;
  telegramUserId: string;
  userId: string;
  activeOrganisationId: string;
  activeOrganisation?: {
    id: string;
    name: string;
    slug: string;
  };
  lastSwitchedAt: Date | string;
}

export interface ITelegramInlineKeyboardButton {
  text: string;
  callback_data?: string;
  url?: string;
}

export interface ITelegramInlineKeyboardMarkup {
  inline_keyboard: ITelegramInlineKeyboardButton[][];
}

export interface ITelegramUser {
  id: number | string;
  is_bot?: boolean;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
}

export interface ITelegramChat {
  id: number | string;
  type: 'private' | 'group' | 'supergroup' | 'channel';
  title?: string;
  username?: string;
  first_name?: string;
  last_name?: string;
}

export interface ITelegramMessage {
  message_id: number;
  from?: ITelegramUser;
  chat: ITelegramChat;
  date: number;
  text?: string;
  entities?: Array<{ type: string; offset: number; length: number }>;
}

export interface ITelegramCallbackQuery {
  id: string;
  from: ITelegramUser;
  message?: ITelegramMessage;
  data?: string;
}

export interface ITelegramUpdate {
  update_id: number;
  message?: ITelegramMessage;
  edited_message?: ITelegramMessage;
  callback_query?: ITelegramCallbackQuery;
}

export interface ITelegramNotificationPreference {
  id: string;
  userId: string;
  telegramUserId: string;
  organisationId: string;
  leadAssignments: boolean;
  taskReminders: boolean;
  pipelineChanges: boolean;
  discoveryCompletions: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart?: string | null;
  quietHoursEnd?: string | null;
}

export interface ITelegramAnalyticsMetrics {
  totalLinkedUsers: number;
  activeLinkedUsers: number;
  totalMessagesProcessed: number;
  totalCommandsExecuted: number;
  successfulCommands: number;
  failedCommands: number;
  discoverySearchesInitiated: number;
  crmLeadsAccessed: number;
  notificationsDelivered: number;
  notificationsFailed: number;
  aiRequestsCount: number;
}

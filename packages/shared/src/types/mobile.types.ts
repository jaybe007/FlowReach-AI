/**
 * FLOWREACH AI — MOBILE & CROSS-PLATFORM TYPES
 * Phase 14: Enterprise Mobile Application, PWA & Mobile API
 */

export type MobilePlatform = 'ios' | 'android' | 'web';

export type PushProvider = 'expo' | 'apns' | 'fcm';

export type NotificationCategory =
  | 'approvals'
  | 'leads'
  | 'deals'
  | 'messages'
  | 'system_alerts'
  | 'general';

export type DeliveryStatus = 'pending' | 'sent' | 'delivered' | 'failed';

export type SyncStatus = 'pending' | 'synced' | 'conflict' | 'failed';

export type SyncAction = 'create' | 'update' | 'delete';

export type SyncEntityType =
  | 'lead'
  | 'deal_note'
  | 'approval_response'
  | 'task'
  | 'communication';

export interface MobileDeviceDto {
  id: string;
  userId: string;
  organisationId: string;
  deviceId: string;
  platform: MobilePlatform;
  model?: string;
  osVersion?: string;
  appVersion?: string;
  isActive: boolean;
  lastActiveAt: string;
  createdAt: string;
}

export interface RegisterDeviceDto {
  deviceId: string;
  platform: MobilePlatform;
  model?: string;
  osVersion?: string;
  appVersion?: string;
  pushToken?: string;
  pushProvider?: PushProvider;
}

export interface RegisterPushTokenDto {
  deviceId: string;
  token: string;
  provider: PushProvider;
}

export interface MobileSessionDto {
  id: string;
  deviceId: string;
  userId: string;
  ipAddress?: string;
  userAgent?: string;
  isRevoked: boolean;
  expiresAt: string;
  lastUsedAt: string;
  createdAt: string;
}

export interface MobileNotificationDto {
  id: string;
  userId: string;
  organisationId: string;
  category: NotificationCategory;
  title: string;
  body: string;
  data?: Record<string, any>;
  deepLink?: string;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
}

export interface MobileNotificationPreferenceDto {
  id: string;
  userId: string;
  organisationId: string;
  category: NotificationCategory;
  pushEnabled: boolean;
  emailEnabled: boolean;
  inAppEnabled: boolean;
  quietHoursStart?: string;
  quietHoursEnd?: string;
}

export interface UpdateNotificationPreferenceDto {
  category: NotificationCategory;
  pushEnabled?: boolean;
  emailEnabled?: boolean;
  inAppEnabled?: boolean;
  quietHoursStart?: string;
  quietHoursEnd?: string;
}

export interface MobileOfflineDraftDto {
  id?: string;
  clientDraftId: string;
  entityType: SyncEntityType;
  action: SyncAction;
  draftPayload: Record<string, any>;
  syncStatus?: SyncStatus;
  conflictReason?: string;
  clientCreatedAt: string;
}

export interface SyncBatchRequestDto {
  deviceId: string;
  drafts: MobileOfflineDraftDto[];
}

export interface SyncBatchResponseDto {
  jobId: string;
  syncedCount: number;
  conflictCount: number;
  failedCount: number;
  results: {
    clientDraftId: string;
    serverEntityId?: string;
    syncStatus: SyncStatus;
    conflictReason?: string;
  }[];
}

export interface MobileDashboardSummaryDto {
  activeOrgId: string;
  activeOrgName: string;
  userRole: string;
  unreadNotificationsCount: number;
  pendingApprovalsCount: number;
  totalLeadsCount: number;
  activeOpportunitiesValue: number;
  openConversationsCount: number;
  recentNotifications: MobileNotificationDto[];
  quickActions: {
    id: string;
    title: string;
    action: string;
    icon: string;
  }[];
  offlineSyncStatus: {
    pendingDraftsCount: number;
    lastSyncedAt?: string;
  };
}

export interface MobileAppVersionCheckDto {
  platform: MobilePlatform;
  currentVersion: string;
  isSupported: boolean;
  isMandatoryUpdate: boolean;
  latestVersion: string;
  storeUrl?: string;
  releaseNotes?: string;
}

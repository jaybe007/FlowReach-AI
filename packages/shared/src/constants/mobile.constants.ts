/**
 * FLOWREACH AI — MOBILE & CROSS-PLATFORM CONSTANTS
 * Phase 14: Enterprise Mobile Application, PWA & Mobile API
 */

export const MOBILE_PLATFORMS = ['ios', 'android', 'web'] as const;

export const PUSH_PROVIDERS = ['expo', 'apns', 'fcm'] as const;

export const NOTIFICATION_CATEGORIES = [
  'approvals',
  'leads',
  'deals',
  'messages',
  'system_alerts',
  'general',
] as const;

export const DEFAULT_MOBILE_NOTIFICATION_PREFERENCES = [
  {
    category: 'approvals',
    pushEnabled: true,
    emailEnabled: true,
    inAppEnabled: true,
  },
  {
    category: 'leads',
    pushEnabled: true,
    emailEnabled: false,
    inAppEnabled: true,
  },
  {
    category: 'deals',
    pushEnabled: true,
    emailEnabled: false,
    inAppEnabled: true,
  },
  {
    category: 'messages',
    pushEnabled: true,
    emailEnabled: false,
    inAppEnabled: true,
  },
  {
    category: 'system_alerts',
    pushEnabled: true,
    emailEnabled: true,
    inAppEnabled: true,
  },
  {
    category: 'general',
    pushEnabled: true,
    emailEnabled: false,
    inAppEnabled: true,
  },
] as const;

export const SYNC_CONSTANTS = {
  DEFAULT_BATCH_SIZE: 50,
  MAX_BATCH_SIZE: 200,
  AUTO_SYNC_INTERVAL_MS: 30000, // 30 seconds when active
  MAX_RETRY_ATTEMPTS: 5,
  DRAFT_RETENTION_DAYS: 30,
};

export const MOBILE_SECURITY_CONSTANTS = {
  SESSION_EXPIRY_DAYS: 30,
  BIOMETRIC_KEY_ALIAS: 'flowreach_mobile_biometric_key',
  SECURE_TOKEN_STORAGE_KEY: 'flowreach_auth_tokens',
  DEVICE_REGISTRY_KEY: 'flowreach_device_info',
  MAX_CONCURRENT_MOBILE_DEVICES: 5,
};

export const MOBILE_APP_CONFIG = {
  APP_NAME: 'FlowReach AI',
  APP_VERSION: '1.14.0',
  BUILD_NUMBER: 140,
  BUNDLE_ID_IOS: 'com.cloudcurrent.flowreach',
  PACKAGE_NAME_ANDROID: 'com.cloudcurrent.flowreach',
  SCHEME: 'flowreach',
  UNIVERSAL_LINK_DOMAIN: 'app.flowreach.ai',
  SUPPORT_EMAIL: 'support@cloudcurrent.com',
  MIN_SUPPORTED_VERSION_IOS: '1.10.0',
  MIN_SUPPORTED_VERSION_ANDROID: '1.10.0',
};

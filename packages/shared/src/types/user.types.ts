export interface IUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  avatarUrl?: string | null;
  isActive: boolean;
  isSuperAdmin: boolean;
  isEmailVerified: boolean;
  mfaEnabled: boolean;
  lastLoginAt?: Date | string | null;
  lastLoginIp?: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface IUserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  avatarUrl?: string | null;
  isActive: boolean;
  isSuperAdmin: boolean;
  isEmailVerified: boolean;
  createdAt: Date | string;
}

export interface IUpdateProfileRequest {
  firstName?: string;
  lastName?: string;
  phone?: string;
  avatarUrl?: string;
}

export interface IChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface IUserSession {
  id: string;
  userId: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: Date | string;
  expiresAt: Date | string;
  isCurrent?: boolean;
}

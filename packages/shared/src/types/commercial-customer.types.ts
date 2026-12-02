// ============================================================================
// FLOWREACH AI — PHASE 22: COMMERCIAL CUSTOMER TYPES & INTERFACES
// ============================================================================

import {
  CommercialLifecycleStatusType,
  CUSTOMER_VERIFICATION_STATUS,
  PRIVACY_REQUEST_TYPE,
  PRIVACY_REQUEST_STATUS,
} from '../constants/commercial-customer.constants';

export type CustomerVerificationStatusType =
  (typeof CUSTOMER_VERIFICATION_STATUS)[keyof typeof CUSTOMER_VERIFICATION_STATUS];

export type PrivacyRequestTypeType =
  (typeof PRIVACY_REQUEST_TYPE)[keyof typeof PRIVACY_REQUEST_TYPE];

export type PrivacyRequestStatusType =
  (typeof PRIVACY_REQUEST_STATUS)[keyof typeof PRIVACY_REQUEST_STATUS];

export interface ICommercialCustomerProfile {
  id: string;
  organisationId: string;
  companyLegalName: string;
  tradingName?: string | null;
  businessRegistrationNumber?: string | null;
  taxIdentificationNumber?: string | null;
  vatNumber?: string | null;
  billingEmail: string;
  billingContactName: string;
  billingContactPhone?: string | null;
  billingAddressLine1: string;
  billingAddressLine2?: string | null;
  city: string;
  state?: string | null;
  postalCode?: string | null;
  countryCode: string;
  preferredCurrency: string;
  preferredInvoiceLanguage: string;
  businessCategory?: string | null;
  customerClassification: string;
  lifecycleStatus: CommercialLifecycleStatusType | string;
  onboardingStage: number;
  onboardingCompletedAt?: Date | string | null;
  verificationStatus: CustomerVerificationStatusType | string;
  verifiedAt?: Date | string | null;
  verifiedByUserId?: string | null;
  suspensionReason?: string | null;
  suspendedAt?: Date | string | null;
  reactivatedAt?: Date | string | null;
  decommissionRequestedAt?: Date | string | null;
  decommissionedAt?: Date | string | null;
  metadata?: Record<string, any>;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface ICreateCommercialProfileRequest {
  companyLegalName: string;
  tradingName?: string;
  businessRegistrationNumber?: string;
  taxIdentificationNumber?: string;
  vatNumber?: string;
  billingEmail: string;
  billingContactName: string;
  billingContactPhone?: string;
  billingAddressLine1: string;
  billingAddressLine2?: string;
  city: string;
  state?: string;
  postalCode?: string;
  countryCode?: string;
  preferredCurrency?: string;
  preferredInvoiceLanguage?: string;
  businessCategory?: string;
  customerClassification?: string;
}

export interface IUpdateCommercialProfileRequest {
  companyLegalName?: string;
  tradingName?: string;
  businessRegistrationNumber?: string;
  taxIdentificationNumber?: string;
  vatNumber?: string;
  billingEmail?: string;
  billingContactName?: string;
  billingContactPhone?: string;
  billingAddressLine1?: string;
  billingAddressLine2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  countryCode?: string;
  preferredCurrency?: string;
  preferredInvoiceLanguage?: string;
  businessCategory?: string;
}

export interface ITransitionLifecycleRequest {
  toState: CommercialLifecycleStatusType | string;
  triggerReason: string;
  metadata?: Record<string, any>;
}

export interface IOnboardingStepRequest {
  stage: number;
  data: Record<string, any>;
}

export interface IOnboardingStatusResponse {
  organisationId: string;
  currentStage: number;
  isCompleted: boolean;
  completedAt?: Date | string | null;
  stageProgress: {
    stage: number;
    title: string;
    completed: boolean;
  }[];
}

export interface ICustomerPrivacyRequest {
  id: string;
  organisationId: string;
  requestedByUserId: string;
  requestType: PrivacyRequestTypeType | string;
  status: PrivacyRequestStatusType | string;
  legalHold: boolean;
  legalHoldReason?: string | null;
  retentionExemptions: string[];
  downloadUrl?: string | null;
  downloadExpiresAt?: Date | string | null;
  processedAt?: Date | string | null;
  rejectionReason?: string | null;
  auditNotes?: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface ICreatePrivacyRequestDto {
  requestType: PrivacyRequestTypeType | string;
  auditNotes?: string;
}

export interface ICustomerLifecycleAudit {
  id: string;
  organisationId: string;
  actorUserId?: string | null;
  actorType: string;
  fromState?: string | null;
  toState: string;
  triggerReason: string;
  metadata?: Record<string, any>;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: Date | string;
}

export interface IInitiateVerificationResponse {
  organisationId: string;
  verificationStatus: string;
  expiresAt: Date | string;
  message: string;
  token?: string; // Returned only in development/testing mode
}

export interface IConfirmVerificationRequest {
  token: string;
}

export interface IOwnershipTransferRequest {
  newOwnerUserId: string;
  transferReason: string;
  confirmationCode: string;
}

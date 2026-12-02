// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 6: CUSTOMER BILLING & INVOICE CONSTANTS
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

export const INVOICE_STATUS = {
  DRAFT: 'DRAFT',
  ISSUED: 'ISSUED',
  SENT: 'SENT',
  PARTIALLY_PAID: 'PARTIALLY_PAID',
  PAID: 'PAID',
  OVERDUE: 'OVERDUE',
  VOID: 'VOID',
  CANCELLED: 'CANCELLED',
} as const;

export type InvoiceStatusType = (typeof INVOICE_STATUS)[keyof typeof INVOICE_STATUS];

export const VALID_INVOICE_TRANSITIONS: Record<InvoiceStatusType, readonly InvoiceStatusType[]> = {
  [INVOICE_STATUS.DRAFT]: [INVOICE_STATUS.ISSUED, INVOICE_STATUS.VOID, INVOICE_STATUS.CANCELLED],
  [INVOICE_STATUS.ISSUED]: [
    INVOICE_STATUS.SENT,
    INVOICE_STATUS.PARTIALLY_PAID,
    INVOICE_STATUS.PAID,
    INVOICE_STATUS.OVERDUE,
    INVOICE_STATUS.VOID,
    INVOICE_STATUS.CANCELLED,
  ],
  [INVOICE_STATUS.SENT]: [
    INVOICE_STATUS.PARTIALLY_PAID,
    INVOICE_STATUS.PAID,
    INVOICE_STATUS.OVERDUE,
    INVOICE_STATUS.VOID,
    INVOICE_STATUS.CANCELLED,
  ],
  [INVOICE_STATUS.PARTIALLY_PAID]: [
    INVOICE_STATUS.PAID,
    INVOICE_STATUS.OVERDUE,
    INVOICE_STATUS.VOID,
  ],
  [INVOICE_STATUS.PAID]: [], // Terminal state, adjustments require Credit Note
  [INVOICE_STATUS.OVERDUE]: [
    INVOICE_STATUS.PARTIALLY_PAID,
    INVOICE_STATUS.PAID,
    INVOICE_STATUS.VOID,
    INVOICE_STATUS.CANCELLED,
  ],
  [INVOICE_STATUS.VOID]: [], // Terminal state
  [INVOICE_STATUS.CANCELLED]: [], // Terminal state
};

export const INVOICE_LINE_ITEM_TYPE = {
  SUBSCRIPTION_PLAN: 'SUBSCRIPTION_PLAN',
  SUBSCRIPTION_RENEWAL: 'SUBSCRIPTION_RENEWAL',
  SUBSCRIPTION_UPGRADE: 'SUBSCRIPTION_UPGRADE',
  SUBSCRIPTION_ADDON: 'SUBSCRIPTION_ADDON',
  PROFESSIONAL_SERVICES: 'PROFESSIONAL_SERVICES',
  ENTERPRISE_CONTRACT: 'ENTERPRISE_CONTRACT',
  APPROVED_ADJUSTMENT: 'APPROVED_ADJUSTMENT',
  OTHER: 'OTHER',
} as const;

export type InvoiceLineItemType = (typeof INVOICE_LINE_ITEM_TYPE)[keyof typeof INVOICE_LINE_ITEM_TYPE];

export const CREDIT_NOTE_STATUS = {
  DRAFT: 'DRAFT',
  ISSUED: 'ISSUED',
  APPLIED: 'APPLIED',
  VOIDED: 'VOIDED',
} as const;

export type CreditNoteStatusType = (typeof CREDIT_NOTE_STATUS)[keyof typeof CREDIT_NOTE_STATUS];

export const VALID_CREDIT_NOTE_TRANSITIONS: Record<CreditNoteStatusType, readonly CreditNoteStatusType[]> = {
  [CREDIT_NOTE_STATUS.DRAFT]: [CREDIT_NOTE_STATUS.ISSUED, CREDIT_NOTE_STATUS.VOIDED],
  [CREDIT_NOTE_STATUS.ISSUED]: [CREDIT_NOTE_STATUS.APPLIED, CREDIT_NOTE_STATUS.VOIDED],
  [CREDIT_NOTE_STATUS.APPLIED]: [],
  [CREDIT_NOTE_STATUS.VOIDED]: [],
};

export const PAYMENT_ALLOCATION_STATUS = {
  ALLOCATED: 'ALLOCATED',
  REVERSED: 'REVERSED',
} as const;

export type PaymentAllocationStatusType = (typeof PAYMENT_ALLOCATION_STATUS)[keyof typeof PAYMENT_ALLOCATION_STATUS];

export const PAYMENT_ALLOCATION_SOURCE = {
  AUTOMATIC_WEBHOOK: 'AUTOMATIC_WEBHOOK',
  MANUAL_ADMIN: 'MANUAL_ADMIN',
  RECONCILIATION: 'RECONCILIATION',
} as const;

export type PaymentAllocationSourceType = (typeof PAYMENT_ALLOCATION_SOURCE)[keyof typeof PAYMENT_ALLOCATION_SOURCE];

export const BILLING_DOCUMENT_TYPE = {
  INVOICE_PDF: 'INVOICE_PDF',
  CREDIT_NOTE_PDF: 'CREDIT_NOTE_PDF',
  RECEIPT_PDF: 'RECEIPT_PDF',
} as const;

export type BillingDocumentType = (typeof BILLING_DOCUMENT_TYPE)[keyof typeof BILLING_DOCUMENT_TYPE];

export const BILLING_AUDIT_ACTION = {
  INVOICE_CREATED: 'billing.invoice_created',
  INVOICE_ISSUED: 'billing.invoice_issued',
  INVOICE_VOIDED: 'billing.invoice_voided',
  PAYMENT_ALLOCATED: 'billing.payment_allocated',
  PAYMENT_ALLOCATION_REVERSED: 'billing.payment_allocation_reversed',
  CREDIT_NOTE_CREATED: 'billing.credit_note_created',
  CREDIT_NOTE_ISSUED: 'billing.credit_note_issued',
  CREDIT_NOTE_VOIDED: 'billing.credit_note_voided',
  PROFILE_UPDATED: 'billing.profile_updated',
  CONTACT_CREATED: 'billing.contact_created',
  CONTACT_UPDATED: 'billing.contact_updated',
  CONTACT_DELETED: 'billing.contact_deleted',
  DOCUMENT_GENERATED: 'billing.document_generated',
  DOCUMENT_DOWNLOADED: 'billing.document_downloaded',
} as const;

export type BillingAuditActionType = (typeof BILLING_AUDIT_ACTION)[keyof typeof BILLING_AUDIT_ACTION];

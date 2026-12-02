// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 6: CUSTOMER BILLING & INVOICE TYPES
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  InvoiceStatusType,
  InvoiceLineItemType,
  CreditNoteStatusType,
  PaymentAllocationStatusType,
  PaymentAllocationSourceType,
  BillingDocumentType,
} from '../constants/customer-billing.constants';
import { SupportedCurrency } from '../constants/commercial-catalogue.constants';

export interface BillingProfileDto {
  legalName?: string;
  displayName?: string;
  billingEmail: string;
  billingPhone?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  stateOrRegion?: string;
  postalCode?: string;
  country: string;
  taxId?: string;
  taxType?: string; // 'VAT', 'GST', 'EIN', etc.
  purchaseOrderRef?: string;
  currency?: SupportedCurrency;
  metadata?: Record<string, any>;
}

export interface BillingProfileResponse extends BillingProfileDto {
  id: string;
  organisationId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface BillingContactDto {
  name: string;
  email: string;
  phone?: string;
  isPrimary?: boolean;
  roleOrTitle?: string;
  notificationTypes?: string[];
}

export interface BillingContactResponse extends BillingContactDto {
  id: string;
  organisationId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface InvoiceLineItemDto {
  description: string;
  quantity: number;
  unitPriceDecimal: number;
  unitPriceMinorUnits?: bigint | string;
  itemType: InvoiceLineItemType;
  discountMinorUnits?: bigint | string;
  metadata?: Record<string, any>;
}

export interface InvoiceLineItemResponse {
  id: string;
  invoiceId: string;
  description: string;
  quantity: number;
  unitPriceDecimal: number;
  unitPriceMinorUnits: string;
  amountDecimal: number;
  amountMinorUnits: string;
  discountMinorUnits: string;
  itemType: InvoiceLineItemType;
  metadata?: Record<string, any>;
}

export interface InvoiceImmutableSnapshot {
  invoiceNumber: string;
  organisationId: string;
  organisationName: string;
  legalName?: string;
  billingEmail: string;
  billingAddress: {
    addressLine1?: string;
    addressLine2?: string;
    city?: string;
    stateOrRegion?: string;
    postalCode?: string;
    country: string;
  };
  taxId?: string;
  currency: string;
  items: Array<{
    description: string;
    quantity: number;
    unitPriceMinor: string;
    unitPriceDecimal: number;
    amountMinor: string;
    amountDecimal: number;
    itemType: string;
  }>;
  subtotalMinor: string;
  subtotalDecimal: number;
  discountMinor: string;
  discountDecimal: number;
  taxMinor: string;
  taxDecimal: number;
  totalMinor: string;
  totalDecimal: number;
  issueDate: string;
  dueDate: string;
  billingPeriodStart?: string;
  billingPeriodEnd?: string;
  issuerDetails: {
    name: string;
    website: string;
    supportEmail: string;
    tagline: string;
  };
  snapshotTimestamp: string;
}

export interface CreateInvoiceDto {
  organisationId: string;
  subscriptionId?: string;
  currency?: SupportedCurrency;
  dueDate: Date;
  billingPeriodStart?: Date;
  billingPeriodEnd?: Date;
  notes?: string;
  items: InvoiceLineItemDto[];
  sourceEventType?: string;
  sourceEventId?: string;
  issueImmediately?: boolean;
}

export interface InvoiceSummaryResponse {
  id: string;
  invoiceNumber: string;
  organisationId: string;
  subscriptionId?: string | null;
  status: InvoiceStatusType;
  currency: string;
  subtotalDecimal: number;
  subtotalMinorUnits: string;
  discountDecimal: number;
  discountMinorUnits: string;
  taxDecimal: number;
  taxMinorUnits: string;
  totalDecimal: number;
  totalMinorUnits: string;
  amountPaidDecimal: number;
  amountPaidMinorUnits: string;
  balanceDueDecimal: number;
  balanceDueMinorUnits: string;
  issueDate: Date;
  dueDate: Date;
  billingPeriodStart?: Date | null;
  billingPeriodEnd?: Date | null;
  paidAt?: Date | null;
  pdfDocumentUrl?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface InvoiceDetailResponse extends InvoiceSummaryResponse {
  billingAddress: Record<string, any>;
  notes?: string | null;
  items: InvoiceLineItemResponse[];
  allocations: PaymentAllocationResponse[];
  creditNotes: CreditNoteSummaryResponse[];
  snapshotHash?: string | null;
}

export interface AllocatePaymentDto {
  invoiceId: string;
  transactionId: string;
  amountMinorUnits?: bigint | string;
  amountDecimal?: number;
  source?: PaymentAllocationSourceType;
  notes?: string;
}

export interface PaymentAllocationResponse {
  id: string;
  invoiceId: string;
  transactionId: string;
  transactionReference: string;
  organisationId: string;
  allocatedAmountDecimal: number;
  allocatedAmountMinorUnits: string;
  currency: string;
  allocationDate: Date;
  allocationSource: PaymentAllocationSourceType;
  status: PaymentAllocationStatusType;
  notes?: string | null;
  createdAt: Date;
}

export interface CreateCreditNoteDto {
  invoiceId: string;
  reason: string;
  amountMinorUnits?: bigint | string;
  amountDecimal?: number;
  refundId?: string;
  items?: Array<{
    description: string;
    amountMinorUnits: bigint | string;
    quantity?: number;
    originalInvoiceItemId?: string;
  }>;
}

export interface CreditNoteSummaryResponse {
  id: string;
  creditNoteNumber: string;
  organisationId: string;
  invoiceId: string;
  invoiceNumber: string;
  status: CreditNoteStatusType;
  reason: string;
  currency: string;
  totalAmountDecimal: number;
  totalMinorUnits: string;
  issuedAt?: Date | null;
  pdfDocumentUrl?: string | null;
  createdAt: Date;
}

export interface BillingOverviewResponse {
  subscription: {
    planName: string;
    tier: string;
    status: string;
    billingInterval: string;
    amountDecimal: number;
    currency: string;
    currentPeriodEnd?: Date | null;
  } | null;
  outstandingBalanceMinorUnits: string;
  outstandingBalanceDecimal: number;
  currency: string;
  totalPaidInvoices: number;
  totalOutstandingInvoices: number;
  totalInvoicesCount: number;
  recentInvoices: InvoiceSummaryResponse[];
  recentPayments: PaymentAllocationResponse[];
}

export interface BillingDocumentResponse {
  id: string;
  organisationId: string;
  documentType: BillingDocumentType;
  filename: string;
  fileSize: number;
  mimeType: string;
  downloadUrl: string;
  contentHash: string;
  createdAt: Date;
}

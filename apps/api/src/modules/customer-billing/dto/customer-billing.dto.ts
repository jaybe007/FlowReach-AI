// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 6: CUSTOMER BILLING & INVOICE DTOS
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsObject,
  IsArray,
  Min,
  IsIn,
  IsEmail,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  INVOICE_STATUS,
  InvoiceStatusType,
  INVOICE_LINE_ITEM_TYPE,
  InvoiceLineItemType,
  CREDIT_NOTE_STATUS,
  CreditNoteStatusType,
  PAYMENT_ALLOCATION_SOURCE,
  PaymentAllocationSourceType,
  SUPPORTED_CURRENCIES,
  SupportedCurrency,
} from '@flowreach/shared';

// ------------------------------------------------------------------------------
// BILLING PROFILE & CONTACT DTOS
// ------------------------------------------------------------------------------

export class UpdateBillingProfileDto {
  @IsString()
  @IsOptional()
  legalName?: string;

  @IsString()
  @IsOptional()
  displayName?: string;

  @IsEmail()
  @IsNotEmpty()
  billingEmail!: string;

  @IsString()
  @IsOptional()
  billingPhone?: string;

  @IsString()
  @IsOptional()
  addressLine1?: string;

  @IsString()
  @IsOptional()
  addressLine2?: string;

  @IsString()
  @IsOptional()
  city?: string;

  @IsString()
  @IsOptional()
  stateOrRegion?: string;

  @IsString()
  @IsOptional()
  postalCode?: string;

  @IsString()
  @IsNotEmpty()
  country!: string;

  @IsString()
  @IsOptional()
  taxId?: string;

  @IsString()
  @IsOptional()
  taxType?: string; // 'VAT', 'GST', 'EIN', etc.

  @IsString()
  @IsOptional()
  purchaseOrderRef?: string;

  @IsIn(SUPPORTED_CURRENCIES)
  @IsOptional()
  currency?: SupportedCurrency;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

export class CreateBillingContactDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsBoolean()
  @IsOptional()
  isPrimary?: boolean;

  @IsString()
  @IsOptional()
  roleOrTitle?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  notificationTypes?: string[];
}

export class UpdateBillingContactDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsBoolean()
  @IsOptional()
  isPrimary?: boolean;

  @IsString()
  @IsOptional()
  roleOrTitle?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  notificationTypes?: string[];
}

// ------------------------------------------------------------------------------
// INVOICE CREATION & MODIFICATION DTOS
// ------------------------------------------------------------------------------

export class CreateInvoiceLineItemDto {
  @IsString()
  @IsNotEmpty()
  description!: string;

  @IsNumber()
  @Min(0.01)
  quantity!: number;

  @IsNumber()
  @Min(0)
  unitPriceDecimal!: number;

  @IsString()
  @IsOptional()
  itemType?: InvoiceLineItemType;

  @IsNumber()
  @Min(0)
  @IsOptional()
  discountDecimal?: number;

  @IsString()
  @IsOptional()
  taxCategoryId?: string;

  @IsBoolean()
  @IsOptional()
  isTaxInclusive?: boolean;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

export class CreateInvoiceDto {
  @IsString()
  @IsOptional()
  organisationId?: string;

  @IsString()
  @IsOptional()
  subscriptionId?: string;

  @IsIn(SUPPORTED_CURRENCIES)
  @IsOptional()
  currency?: SupportedCurrency;

  @IsOptional()
  dueDate?: string | Date;

  @IsOptional()
  billingPeriodStart?: string | Date;

  @IsOptional()
  billingPeriodEnd?: string | Date;

  @IsString()
  @IsOptional()
  purchaseOrderRef?: string;

  @IsString()
  @IsOptional()
  notes?: string;

  @IsString()
  @IsOptional()
  termsAndConditions?: string;

  @IsString()
  @IsOptional()
  sourceEventType?: string;

  @IsString()
  @IsOptional()
  sourceEventId?: string;

  @IsBoolean()
  @IsOptional()
  isTaxInclusive?: boolean;

  @IsBoolean()
  @IsOptional()
  discountAfterTax?: boolean;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateInvoiceLineItemDto)
  items!: CreateInvoiceLineItemDto[];

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;

  @IsBoolean()
  @IsOptional()
  autoIssue?: boolean;
}

export class QueryInvoicesDto {
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  page?: number = 1;

  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  limit?: number = 20;

  @IsString()
  @IsOptional()
  status?: InvoiceStatusType;

  @IsString()
  @IsOptional()
  search?: string;

  @IsOptional()
  startDate?: string;

  @IsOptional()
  endDate?: string;

  @IsString()
  @IsOptional()
  subscriptionId?: string;
}

export class VoidInvoiceDto {
  @IsString()
  @IsNotEmpty()
  reason!: string;
}

// ------------------------------------------------------------------------------
// PAYMENT ALLOCATION DTOS
// ------------------------------------------------------------------------------

export class AllocatePaymentDto {
  @IsString()
  @IsNotEmpty()
  transactionId!: string;

  @IsString()
  @IsNotEmpty()
  invoiceId!: string;

  @IsNumber()
  @Min(0.01)
  @IsOptional()
  amountDecimal?: number;

  @IsString()
  @IsOptional()
  allocationSource?: PaymentAllocationSourceType;

  @IsString()
  @IsOptional()
  notes?: string;
}

// ------------------------------------------------------------------------------
// CREDIT NOTE DTOS
// ------------------------------------------------------------------------------

export class CreateCreditNoteLineItemDto {
  @IsString()
  @IsNotEmpty()
  description!: string;

  @IsNumber()
  @Min(0.01)
  quantity!: number;

  @IsNumber()
  @Min(0)
  unitPriceDecimal!: number;

  @IsString()
  @IsOptional()
  originalInvoiceItemId?: string;
}

export class CreateCreditNoteDto {
  @IsString()
  @IsNotEmpty()
  invoiceId!: string;

  @IsString()
  @IsNotEmpty()
  reason!: string;

  @IsString()
  @IsOptional()
  refundId?: string;

  @IsNumber()
  @Min(0.01)
  @IsOptional()
  amountDecimal?: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateCreditNoteLineItemDto)
  @IsOptional()
  items?: CreateCreditNoteLineItemDto[];

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

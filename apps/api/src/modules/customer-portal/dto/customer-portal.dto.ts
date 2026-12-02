// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 9: CUSTOMER SELF-SERVICE PORTAL DTOS
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  IsString,
  IsOptional,
  IsBoolean,
  IsNumber,
  IsIn,
  Min,
  Max,
  MinLength,
  Matches,
} from 'class-validator';

export class AddPaymentMethodDto {
  @IsString()
  @IsIn(['STRIPE', 'PAYSTACK', 'FLUTTERWAVE', 'BANK_TRANSFER'])
  provider!: 'STRIPE' | 'PAYSTACK' | 'FLUTTERWAVE' | 'BANK_TRANSFER';

  @IsOptional()
  @IsString()
  @IsIn(['CARD', 'BANK_ACCOUNT', 'DIRECT_DEBIT', 'MOBILE_MONEY'])
  methodType?: 'CARD' | 'BANK_ACCOUNT' | 'DIRECT_DEBIT' | 'MOBILE_MONEY';

  @IsOptional()
  @IsString()
  providerCustomerId?: string;

  @IsString()
  @MinLength(6)
  providerMethodToken!: string;

  @IsOptional()
  @IsString()
  label?: string;

  @IsOptional()
  @IsString()
  brand?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}$/, { message: 'last4 must contain exactly 4 digits' })
  last4?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(12)
  expiryMonth?: number;

  @IsOptional()
  @IsNumber()
  @Min(2024)
  @Max(2100)
  expiryYear?: number;

  @IsOptional()
  @IsString()
  bankName?: string;

  @IsOptional()
  @IsString()
  accountHolderName?: string;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

export class CreateCommercialTicketDto {
  @IsOptional()
  @IsString()
  @IsIn([
    'BILLING_ENQUIRY',
    'SUBSCRIPTION_CHANGE',
    'LICENSING_ACTIVATION',
    'TAX_COMPLIANCE',
    'QUOTA_UPGRADE',
    'TECHNICAL_SLA',
  ])
  category?:
    | 'BILLING_ENQUIRY'
    | 'SUBSCRIPTION_CHANGE'
    | 'LICENSING_ACTIVATION'
    | 'TAX_COMPLIANCE'
    | 'QUOTA_UPGRADE'
    | 'TECHNICAL_SLA';

  @IsOptional()
  @IsString()
  @IsIn(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

  @IsString()
  @MinLength(4)
  subject!: string;

  @IsString()
  @MinLength(10)
  description!: string;
}

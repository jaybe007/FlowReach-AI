import {
  IsString,
  IsEmail,
  IsOptional,
  IsEnum,
  IsNumber,
  IsBoolean,
  IsObject,
  Min,
  Max,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  COMMERCIAL_LIFECYCLE_STATUS,
  CommercialLifecycleStatusType,
  CUSTOMER_ONBOARDING_STAGES,
  PRIVACY_REQUEST_TYPE,
  PrivacyRequestTypeType,
} from '@flowreach/shared';

export class CreateCommercialProfileDto {
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  companyLegalName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  tradingName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  businessRegistrationNumber?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  taxIdentificationNumber?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  vatNumber?: string;

  @IsEmail()
  billingEmail!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(150)
  billingContactName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  billingContactPhone?: string;

  @IsString()
  @MinLength(3)
  @MaxLength(250)
  billingAddressLine1!: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  billingAddressLine2?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  city!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  state?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  postalCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5)
  countryCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5)
  preferredCurrency?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  preferredInvoiceLanguage?: string;

  @IsOptional()
  @IsString()
  businessCategory?: string;

  @IsOptional()
  @IsString()
  customerClassification?: string;
}

export class UpdateCommercialProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  companyLegalName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  tradingName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  businessRegistrationNumber?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  taxIdentificationNumber?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  vatNumber?: string;

  @IsOptional()
  @IsEmail()
  billingEmail?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  billingContactName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  billingContactPhone?: string;

  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(250)
  billingAddressLine1?: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  billingAddressLine2?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  state?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  postalCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5)
  countryCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5)
  preferredCurrency?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  preferredInvoiceLanguage?: string;

  @IsOptional()
  @IsString()
  businessCategory?: string;
}

export class TransitionLifecycleDto {
  @IsString()
  toState!: string;

  @IsString()
  @MinLength(3)
  @MaxLength(500)
  triggerReason!: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class OnboardingStepDto {
  @IsNumber()
  @Min(1)
  @Max(9)
  stage!: number;

  @IsObject()
  data!: Record<string, any>;
}

export class ConfirmVerificationDto {
  @IsString()
  @MinLength(6)
  token!: string;
}

export class CreatePrivacyRequestDto {
  @IsString()
  requestType!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  auditNotes?: string;
}

export class TransferOwnershipDto {
  @IsString()
  newOwnerUserId!: string;

  @IsString()
  @MinLength(5)
  transferReason!: string;

  @IsString()
  confirmationCode!: string;
}

export class SuspendAccountDto {
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  reason!: string;
}

export class ReactivateAccountDto {
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  reason!: string;
}

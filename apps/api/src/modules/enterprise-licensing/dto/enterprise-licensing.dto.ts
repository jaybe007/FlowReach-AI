// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 8: ENTERPRISE LICENSING DTOS
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  IsString,
  IsOptional,
  IsBoolean,
  IsNumber,
  IsArray,
  IsIn,
  IsDateString,
  ValidateNested,
  Min,
  Max,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateSigningKeyDto {
  @IsOptional()
  @IsString()
  keyId?: string;

  @IsOptional()
  @IsBoolean()
  setAsPrimary?: boolean;
}

export class RotateSigningKeyDto {
  @IsOptional()
  @IsString()
  newKeyId?: string;
}

export class RevokeSigningKeyDto {
  @IsString()
  @MinLength(5)
  reason!: string;
}

export class LicenceEntitlementItemDto {
  @IsString()
  @MinLength(2)
  featureKey!: string;

  @IsBoolean()
  isEnabled!: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  quotaLimit?: number | null;
}

export class IssueEnterpriseLicenceDto {
  @IsString()
  organisationId!: string;

  @IsString()
  @IsIn(['CLOUD_DEDICATED', 'PRIVATE_VPC', 'ON_PREMISE', 'HYBRID_CUSTOM'])
  licenceType!: 'CLOUD_DEDICATED' | 'PRIVATE_VPC' | 'ON_PREMISE' | 'HYBRID_CUSTOM';

  @IsString()
  @MinLength(2)
  customerLegalName!: string;

  @IsOptional()
  @IsString()
  contractReference?: string;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsDateString()
  expiryDate!: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(90)
  gracePeriodDays?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  maxSeats?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  maxDeployments?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  maxMonthlyExecutions?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  maxConcurrency?: number;

  @IsOptional()
  @IsArray()
  @IsIn(['production', 'staging', 'dr', 'sandbox'], { each: true })
  authorizedEnvironments?: ('production' | 'staging' | 'dr' | 'sandbox')[];

  @IsOptional()
  @IsBoolean()
  isOfflineVerificationAllowed?: boolean;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LicenceEntitlementItemDto)
  entitlements?: LicenceEntitlementItemDto[];
}

export class RenewEnterpriseLicenceDto {
  @IsDateString()
  newExpiryDate!: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(90)
  gracePeriodDays?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  maxSeats?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  maxDeployments?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  maxMonthlyExecutions?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  maxConcurrency?: number;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class UpdateLicenceEntitlementsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LicenceEntitlementItemDto)
  entitlements!: LicenceEntitlementItemDto[];
}

export class SuspendLicenceDto {
  @IsString()
  @MinLength(5)
  reason!: string;
}

export class RevokeLicenceDto {
  @IsString()
  @MinLength(5)
  reason!: string;
}

export class ActivateDeploymentDto {
  @IsString()
  @MinLength(10)
  licenceKey!: string;

  @IsString()
  @MinLength(2)
  deploymentName!: string;

  @IsString()
  @IsIn(['production', 'staging', 'dr', 'sandbox'])
  environmentType!: 'production' | 'staging' | 'dr' | 'sandbox';

  @IsOptional()
  @IsString()
  nodeFingerprint?: string;

  @IsOptional()
  @IsString()
  hostname?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  cpuCores?: number;

  @IsOptional()
  @IsString()
  macHash?: string;

  @IsOptional()
  @IsString()
  appVersion?: string;
}

export class SubmitHeartbeatDto {
  @IsString()
  licenceKey!: string;

  @IsString()
  nodeFingerprint!: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  activeSeatsReported?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  monthlyExecutionsReported?: number;

  @IsOptional()
  @IsString()
  appVersion?: string;

  @IsOptional()
  telemetry?: Record<string, any>;
}

export class VerifyLicenceDto {
  @IsString()
  @MinLength(10)
  licenceKey!: string;
}

export class VerifyOfflineBundleDto {
  bundle!: any;

  @IsOptional()
  @IsString()
  trustedPublicKeyPem?: string;
}

// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 13: ENTERPRISE CONTRACTS & PROVISIONING DTOS
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class CreateContractMilestoneDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  milestoneNumber!: number;

  @IsString()
  @MinLength(2)
  title!: string;

  @IsDateString()
  dueDate!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  amountMinorUnits!: number;
}

export class CreateCommercialContractDto {
  @IsString()
  organisationId!: string;

  @IsString()
  @IsIn(['MSA', 'SOW', 'ORDER_FORM', 'PO', 'DPA', 'ENTERPRISE_BUNDLE'])
  contractType!: 'MSA' | 'SOW' | 'ORDER_FORM' | 'PO' | 'DPA' | 'ENTERPRISE_BUNDLE';

  @IsString()
  @MinLength(3)
  title!: string;

  @IsOptional()
  @IsString()
  purchaseOrderNumber?: string;

  @IsDateString()
  effectiveDate!: string;

  @IsDateString()
  terminationDate!: string;

  @IsOptional()
  @IsBoolean()
  autoRenew?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  renewalNoticeDays?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  paymentTermsDays?: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  totalContractValueMinorUnits!: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsString()
  @IsIn(['CLOUD_SHARED', 'CLOUD_DEDICATED', 'PRIVATE_VPC', 'ON_PREMISE', 'HYBRID'])
  deploymentTopology?:
    | 'CLOUD_SHARED'
    | 'CLOUD_DEDICATED'
    | 'PRIVATE_VPC'
    | 'ON_PREMISE'
    | 'HYBRID';

  @IsOptional()
  @IsString()
  slaUptimeTarget?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  seatQuota?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  monthlyExecutionQuota?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxConcurrency?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateContractMilestoneDto)
  milestones?: CreateContractMilestoneDto[];
}

export class CountersignActivateContractDto {
  @IsString()
  @MinLength(2)
  signedByCustomerName!: string;

  @IsOptional()
  @IsString()
  signedByCustomerEmail?: string;

  @IsOptional()
  @IsString()
  pdfDocumentUrl?: string;
}

export class TerminateContractDto {
  @IsString()
  @MinLength(5)
  terminationReason!: string;
}

export class UpdateMilestoneStatusDto {
  @IsString()
  @IsIn(['SCHEDULED', 'INVOICED', 'PAID', 'WAIVED'])
  status!: 'SCHEDULED' | 'INVOICED' | 'PAID' | 'WAIVED';

  @IsOptional()
  @IsString()
  invoiceId?: string;
}

export class CreateProvisioningOrderDto {
  @IsOptional()
  @IsString()
  targetRegion?: string;

  @IsOptional()
  @IsBoolean()
  issueEnterpriseLicence?: boolean;
}

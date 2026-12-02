// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 10: SAAS ADMINISTRATION CONSOLE DTOS
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  IsString,
  IsOptional,
  IsNumber,
  IsIn,
  IsBoolean,
  Min,
  Max,
  MinLength,
} from 'class-validator';

export class RequestMakerCheckerApprovalDto {
  @IsString()
  @IsIn([
    'REFUND_HIGH_VALUE',
    'LICENCE_REVOCATION',
    'DEBT_WRITE_OFF',
    'MANUAL_ENTITLEMENT_OVERRIDE',
    'TENANT_SUSPENSION',
    'CREDIT_NOTE_HIGH_VALUE',
    'SIGNING_KEY_REVOCATION',
  ])
  actionType!:
    | 'REFUND_HIGH_VALUE'
    | 'LICENCE_REVOCATION'
    | 'DEBT_WRITE_OFF'
    | 'MANUAL_ENTITLEMENT_OVERRIDE'
    | 'TENANT_SUSPENSION'
    | 'CREDIT_NOTE_HIGH_VALUE'
    | 'SIGNING_KEY_REVOCATION';

  @IsOptional()
  @IsString()
  organisationId?: string;

  @IsString()
  targetEntityType!: string;

  @IsString()
  targetEntityId!: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  amountMinorUnits?: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  payloadJson?: Record<string, any>;

  @IsString()
  @MinLength(5)
  justification!: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(720)
  expiryHours?: number;
}

export class ReviewMakerCheckerApprovalDto {
  @IsString()
  @IsIn(['APPROVED', 'REJECTED'])
  decision!: 'APPROVED' | 'REJECTED';

  @IsOptional()
  @IsString()
  reviewNotes?: string;
}

export class StartImpersonationSessionDto {
  @IsString()
  targetOrganisationId!: string;

  @IsOptional()
  @IsString()
  targetUserId?: string;

  @IsOptional()
  @IsString()
  @IsIn(['READ_ONLY', 'ASSISTED_SUPPORT'])
  accessMode?: 'READ_ONLY' | 'ASSISTED_SUPPORT';

  @IsString()
  @MinLength(5)
  reason!: string;

  @IsOptional()
  @IsString()
  ticketReference?: string;

  @IsOptional()
  @IsNumber()
  @Min(5)
  @Max(60)
  ttlMinutes?: number;
}

export class ResolveCommercialTicketDto {
  @IsOptional()
  @IsString()
  @IsIn(['IN_PROGRESS', 'WAITING_CUSTOMER', 'RESOLVED', 'CLOSED'])
  status?: 'IN_PROGRESS' | 'WAITING_CUSTOMER' | 'RESOLVED' | 'CLOSED';

  @IsString()
  @MinLength(5)
  resolutionNotes!: string;

  @IsOptional()
  @IsBoolean()
  markResolvedNow?: boolean;
}

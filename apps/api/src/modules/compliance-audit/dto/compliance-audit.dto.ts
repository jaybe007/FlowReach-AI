// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 14: SECURITY & COMPLIANCE AUDIT DTOS
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { IsIn, IsOptional, IsString } from 'class-validator';

export class ExecuteComplianceAuditDto {
  @IsOptional()
  @IsString()
  @IsIn(['FULL_COMMERCIAL', 'LEDGER', 'CRYPTO_SECURITY', 'RBAC_GOVERNANCE'])
  scope?: 'FULL_COMMERCIAL' | 'LEDGER' | 'CRYPTO_SECURITY' | 'RBAC_GOVERNANCE';
}

export class UpdateFindingStatusDto {
  @IsString()
  @IsIn(['OPEN', 'ACKNOWLEDGED', 'RESOLVED'])
  status!: 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';
}

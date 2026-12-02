// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 13: TENANT COMMERCIAL CONTRACTS CONTROLLER
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PermissionCode } from '@flowreach/shared';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CommercialContractService } from '../services/commercial-contract.service';

@ApiTags('Tenant Commercial Contracts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard, PermissionsGuard)
@Controller('api/v1/contracts')
export class CustomerContractsController {
  constructor(private readonly contractService: CommercialContractService) {}

  @Get()
  @Permissions(PermissionCode.TENANT_CONTRACTS_READ)
  @ApiOperation({ summary: 'List active and historical commercial contracts for current tenant' })
  async listTenantContracts(@CurrentTenant() organisationId: string) {
    return this.contractService.listForOrganisation(organisationId);
  }
}

// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 9: UNIFIED CUSTOMER SELF-SERVICE PORTAL CONTROLLER
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PermissionCode } from '@flowreach/shared';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

import { CustomerPortalService } from '../services/customer-portal.service';
import { CustomerPaymentMethodService } from '../services/customer-payment-method.service';
import { CustomerCommercialSupportService } from '../services/customer-commercial-support.service';
import { AddPaymentMethodDto, CreateCommercialTicketDto } from '../dto/customer-portal.dto';

@ApiTags('Customer Self-Service Commercial Portal')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard, PermissionsGuard)
@Controller('api/v1/portal')
export class CustomerPortalController {
  constructor(
    private readonly portalService: CustomerPortalService,
    private readonly paymentMethodService: CustomerPaymentMethodService,
    private readonly supportService: CustomerCommercialSupportService,
  ) {}

  @Get('overview')
  @Permissions(PermissionCode.PORTAL_READ)
  @ApiOperation({ summary: 'Get unified self-service commercial overview for tenant' })
  async getOverview(@CurrentTenant() organisationId: string) {
    return this.portalService.getUnifiedOverview(organisationId);
  }

  @Get('usage')
  @Permissions(PermissionCode.PORTAL_READ)
  @ApiOperation({ summary: 'Get real-time usage and quota utilization bars' })
  async getUsage(@CurrentTenant() organisationId: string) {
    return this.portalService.getUsageAndQuotas(organisationId);
  }

  @Get('plans')
  @Permissions(PermissionCode.PORTAL_READ)
  @ApiOperation({ summary: 'Get public plans catalog compared against current tenant plan' })
  async getPlans(@CurrentTenant() organisationId: string) {
    return this.portalService.getPlanComparisonCatalog(organisationId);
  }

  @Get('addons')
  @Permissions(PermissionCode.PORTAL_READ)
  @ApiOperation({ summary: 'Get add-on marketplace with active tenant assignments' })
  async getAddons(@CurrentTenant() organisationId: string) {
    return this.portalService.getAddonMarketplace(organisationId);
  }

  // --- Tokenized Payment Methods ---
  @Get('payment-methods')
  @Permissions(PermissionCode.PORTAL_READ)
  @ApiOperation({ summary: 'List active tokenized payment methods for organisation' })
  async listPaymentMethods(@CurrentTenant() organisationId: string) {
    return this.paymentMethodService.listPaymentMethods(organisationId);
  }

  @Post('payment-methods')
  @Permissions(PermissionCode.PORTAL_PAYMENT_METHODS_MANAGE)
  @ApiOperation({ summary: 'Register a PCI-safe tokenized payment method' })
  async addPaymentMethod(
    @CurrentTenant() organisationId: string,
    @Body() dto: AddPaymentMethodDto,
  ) {
    return this.paymentMethodService.addPaymentMethod(organisationId, dto);
  }

  @Patch('payment-methods/:id/default')
  @Permissions(PermissionCode.PORTAL_PAYMENT_METHODS_MANAGE)
  @ApiOperation({ summary: 'Set default tokenized payment method for organisation' })
  async setDefaultPaymentMethod(
    @CurrentTenant() organisationId: string,
    @Param('id') id: string,
  ) {
    return this.paymentMethodService.setDefaultPaymentMethod(organisationId, id);
  }

  @Delete('payment-methods/:id')
  @Permissions(PermissionCode.PORTAL_PAYMENT_METHODS_MANAGE)
  @ApiOperation({ summary: 'Revoke and remove a tokenized payment method' })
  async removePaymentMethod(
    @CurrentTenant() organisationId: string,
    @Param('id') id: string,
  ) {
    return this.paymentMethodService.removePaymentMethod(organisationId, id);
  }

  // --- Support & SLA ---
  @Get('support/sla')
  @Permissions(PermissionCode.PORTAL_READ)
  @ApiOperation({ summary: 'Get tenant SLA tier policy and commercial support tickets' })
  async getSupportAndSla(
    @CurrentTenant() organisationId: string,
    @Query('status') status?: string,
  ) {
    const [policy, tickets] = await Promise.all([
      this.supportService.resolveTenantSlaPolicy(organisationId),
      this.supportService.listTickets(organisationId, status),
    ]);
    return { policy, tickets };
  }

  @Post('support/tickets')
  @Permissions(PermissionCode.PORTAL_SUPPORT_MANAGE)
  @ApiOperation({ summary: 'Submit a commercial/billing/licensing SLA support ticket' })
  async createTicket(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateCommercialTicketDto,
  ) {
    return this.supportService.createTicket(organisationId, userId, dto);
  }

  @Post('support/tickets/:id/close')
  @HttpCode(HttpStatus.OK)
  @Permissions(PermissionCode.PORTAL_SUPPORT_MANAGE)
  @ApiOperation({ summary: 'Close a commercial support ticket owned by organisation' })
  async closeTicket(
    @CurrentTenant() organisationId: string,
    @Param('id') id: string,
  ) {
    return this.supportService.closeTicket(organisationId, id);
  }
}

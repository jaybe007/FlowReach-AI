// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 3: COMMERCIAL CATALOGUE PUBLIC CONTROLLER
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  Controller,
  Get,
  Param,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { CommercialPlanService } from '../services/commercial-plan.service';
import { CommercialAddonService } from '../services/commercial-addon.service';
import { CommercialEntitlementService } from '../services/commercial-entitlement.service';
import { CURRENCY_METADATA } from '@flowreach/shared';
import { CatalogueQueryDto } from '../dto/commercial-catalogue.dto';

@ApiTags('Public Commercial Catalogue')
@Controller('commercial-catalogue')
export class CommercialCataloguePublicController {
  constructor(
    private readonly planService: CommercialPlanService,
    private readonly addonService: CommercialAddonService,
    private readonly entitlementService: CommercialEntitlementService,
  ) {}

  @Get('plans')
  @ApiOperation({ summary: 'List public commercial subscription plans with prices' })
  async listPublicPlans(@Query() query: CatalogueQueryDto) {
    return this.planService.listPublicPlans(query);
  }

  @Get('plans/:idOrCode')
  @ApiOperation({ summary: 'Get single public plan details' })
  async getPublicPlan(@Param('idOrCode') idOrCode: string) {
    const plan = await this.planService.getPlanDetails(idOrCode);
    if (!plan.isPublic || !plan.isActive) {
      throw new Error('Plan is not publicly available');
    }
    return plan;
  }

  @Get('addons')
  @ApiOperation({ summary: 'List public commercial add-ons' })
  async listPublicAddons(
    @Query('category') category?: string,
    @Query('currency') currency?: string,
  ) {
    return this.addonService.listAddons({
      category,
      isPublicOnly: true,
      currency,
    });
  }

  @Get('matrix')
  @ApiOperation({ summary: 'Get public plan-feature comparison matrix' })
  async getPublicMatrix() {
    return this.entitlementService.getPlanFeatureMatrix();
  }

  @Get('currencies')
  @ApiOperation({ summary: 'List supported currencies with display metadata' })
  async getCurrencies() {
    return Object.values(CURRENCY_METADATA);
  }
}

// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 3: COMMERCIAL CATALOGUE ADMIN CONTROLLER
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { CommercialProductService } from '../services/commercial-product.service';
import { CommercialPriceBookService } from '../services/commercial-price-book.service';
import { CommercialAddonService } from '../services/commercial-addon.service';
import { CommercialPlanService } from '../services/commercial-plan.service';
import { CommercialEntitlementService } from '../services/commercial-entitlement.service';
import {
  CreateProductDto,
  UpdateProductDto,
  CreatePriceDto,
  UpdatePriceDto,
  CreateAddonDto,
  UpdateAddonDto,
  AttachPlanAddonDto,
  CreateCommercialPlanDto,
  UpdateCommercialPlanDto,
  PublishPlanVersionDto,
  CreateFeatureDto,
  UpdateFeatureDto,
} from '../dto/commercial-catalogue.dto';

@ApiTags('Admin Commercial Catalogue')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('admin/commercial-catalogue')
export class CommercialCatalogueAdminController {
  constructor(
    private readonly productService: CommercialProductService,
    private readonly priceBookService: CommercialPriceBookService,
    private readonly addonService: CommercialAddonService,
    private readonly planService: CommercialPlanService,
    private readonly entitlementService: CommercialEntitlementService,
  ) {}

  // ---------------------------------------------------------------------------
  // PRODUCTS
  // ---------------------------------------------------------------------------
  @Post('products')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a commercial product edition' })
  async createProduct(@Body() dto: CreateProductDto, @CurrentUser('id') userId: string) {
    return this.productService.createProduct(dto, userId);
  }

  @Put('products/:id')
  @ApiOperation({ summary: 'Update an existing commercial product' })
  async updateProduct(
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.productService.updateProduct(id, dto, userId);
  }

  @Get('products')
  @ApiOperation({ summary: 'List commercial products' })
  async listProducts(@Query('status') status?: string) {
    return this.productService.listProducts({ status });
  }

  @Get('products/:id')
  @ApiOperation({ summary: 'Get single commercial product by ID or code' })
  async getProduct(@Param('id') id: string) {
    return this.productService.getProduct(id);
  }

  @Delete('products/:id')
  @ApiOperation({ summary: 'Archive commercial product' })
  async archiveProduct(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.productService.archiveProduct(id, userId);
  }

  // ---------------------------------------------------------------------------
  // PRICES
  // ---------------------------------------------------------------------------
  @Post('prices')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a multi-currency price book entry' })
  async createPrice(@Body() dto: CreatePriceDto, @CurrentUser('id') userId: string) {
    return this.priceBookService.createPrice(dto, userId);
  }

  @Put('prices/:id')
  @ApiOperation({ summary: 'Update a price book entry' })
  async updatePrice(
    @Param('id') id: string,
    @Body() dto: UpdatePriceDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.priceBookService.updatePrice(id, dto, userId);
  }

  @Delete('prices/:id')
  @ApiOperation({ summary: 'Retire an active price book entry' })
  async retirePrice(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.priceBookService.retirePrice(id, userId);
  }

  // ---------------------------------------------------------------------------
  // ADDONS
  // ---------------------------------------------------------------------------
  @Post('addons')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a commercial add-on' })
  async createAddon(@Body() dto: CreateAddonDto, @CurrentUser('id') userId: string) {
    return this.addonService.createAddon(dto, userId);
  }

  @Put('addons/:id')
  @ApiOperation({ summary: 'Update an existing commercial add-on' })
  async updateAddon(
    @Param('id') id: string,
    @Body() dto: UpdateAddonDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.addonService.updateAddon(id, dto, userId);
  }

  @Get('addons')
  @ApiOperation({ summary: 'List all commercial add-ons' })
  async listAddons(@Query('category') category?: string, @Query('status') status?: string) {
    return this.addonService.listAddons({ category, status });
  }

  @Get('addons/:id')
  @ApiOperation({ summary: 'Get add-on details' })
  async getAddon(@Param('id') id: string) {
    return this.addonService.getAddonById(id);
  }

  @Post('plans/:planId/addons')
  @ApiOperation({ summary: 'Attach an add-on to a plan with eligibility rules' })
  async attachAddonToPlan(
    @Param('planId') planId: string,
    @Body() dto: AttachPlanAddonDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.addonService.attachAddonToPlan(planId, dto, userId);
  }

  @Delete('plans/:planId/addons/:addonId')
  @ApiOperation({ summary: 'Detach an add-on from a plan' })
  async detachAddonFromPlan(
    @Param('planId') planId: string,
    @Param('addonId') addonId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.addonService.detachAddonFromPlan(planId, addonId, userId);
  }

  @Delete('addons/:id')
  @ApiOperation({ summary: 'Archive a commercial add-on' })
  async archiveAddon(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.addonService.archiveAddon(id, userId);
  }

  // ---------------------------------------------------------------------------
  // PLANS
  // ---------------------------------------------------------------------------
  @Post('plans')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a commercial plan extending SaasPlan' })
  async createPlan(@Body() dto: CreateCommercialPlanDto, @CurrentUser('id') userId: string) {
    return this.planService.createPlan(dto, userId);
  }

  @Put('plans/:id')
  @ApiOperation({ summary: 'Update an existing commercial plan' })
  async updatePlan(
    @Param('id') id: string,
    @Body() dto: UpdateCommercialPlanDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.planService.updatePlan(id, dto, userId);
  }

  @Get('plans')
  @ApiOperation({ summary: 'List all administrative plans including drafts' })
  async listAdminPlans(
    @Query('status') status?: string,
    @Query('isCustom') isCustom?: boolean,
  ) {
    return this.planService.listAdminPlans({ status, isCustom });
  }

  @Get('plans/:id')
  @ApiOperation({ summary: 'Get detailed plan definition with prices and add-ons' })
  async getPlanDetails(@Param('id') id: string) {
    return this.planService.getPlanDetails(id);
  }

  @Post('plans/:id/publish')
  @ApiOperation({ summary: 'Publish a commercial plan version with immutable snapshot' })
  async publishPlan(
    @Param('id') id: string,
    @Body() dto: PublishPlanVersionDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.planService.publishPlanVersion(id, dto, userId);
  }

  @Delete('plans/:id')
  @ApiOperation({ summary: 'Archive a commercial plan' })
  async archivePlan(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.planService.archivePlan(id, userId);
  }

  // ---------------------------------------------------------------------------
  // FEATURES & ENTITLEMENT MATRIX
  // ---------------------------------------------------------------------------
  @Post('features')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register a feature in the catalogue' })
  async createFeature(@Body() dto: CreateFeatureDto, @CurrentUser('id') userId: string) {
    return this.entitlementService.createFeature(dto, userId);
  }

  @Put('features/:id')
  @ApiOperation({ summary: 'Update a feature in the catalogue' })
  async updateFeature(
    @Param('id') id: string,
    @Body() dto: UpdateFeatureDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.entitlementService.updateFeature(id, dto, userId);
  }

  @Get('features')
  @ApiOperation({ summary: 'List all features in the catalogue' })
  async listFeatures(@Query('category') category?: string, @Query('status') status?: string) {
    return this.entitlementService.listFeatures({ category, status });
  }

  @Get('matrix')
  @ApiOperation({ summary: 'Get the cross-plan feature and quota comparison matrix' })
  async getPlanFeatureMatrix() {
    return this.entitlementService.getPlanFeatureMatrix();
  }
}

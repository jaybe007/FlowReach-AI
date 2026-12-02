import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CommercialCustomerLifecycleService } from '../services/commercial-customer-lifecycle.service';
import {
  CreateCommercialProfileDto,
  UpdateCommercialProfileDto,
  TransitionLifecycleDto,
  TransferOwnershipDto,
  SuspendAccountDto,
  ReactivateAccountDto,
} from '../dto/commercial-customer.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('Commercial Customers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('customers')
export class CommercialCustomerController {
  constructor(
    private readonly lifecycleService: CommercialCustomerLifecycleService,
  ) {}

  @Get('profile')
  @ApiOperation({ summary: 'Get commercial customer profile for current organisation' })
  async getProfile(@Req() req: any) {
    const organisationId = req.activeOrganisationId || req.headers['x-organisation-id'];
    return this.lifecycleService.getProfile(organisationId);
  }

  @Post('profile')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register commercial customer profile' })
  async createProfile(
    @Req() req: any,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateCommercialProfileDto,
  ) {
    const organisationId = req.activeOrganisationId || req.headers['x-organisation-id'];
    return this.lifecycleService.createProfile(organisationId, dto, userId);
  }

  @Patch('profile')
  @ApiOperation({ summary: 'Update commercial customer profile' })
  async updateProfile(
    @Req() req: any,
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateCommercialProfileDto,
  ) {
    const organisationId = req.activeOrganisationId || req.headers['x-organisation-id'];
    return this.lifecycleService.updateProfile(organisationId, dto, userId);
  }

  @Post('lifecycle/transition')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Execute validated customer lifecycle state transition' })
  async transitionState(
    @Req() req: any,
    @CurrentUser('id') userId: string,
    @Body() dto: TransitionLifecycleDto,
  ) {
    const organisationId = req.activeOrganisationId || req.headers['x-organisation-id'];
    return this.lifecycleService.transitionState(organisationId, dto, {
      userId,
      actorType: 'user',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post('lifecycle/suspend')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Suspend organisation account safely' })
  async suspendAccount(
    @Req() req: any,
    @CurrentUser('id') userId: string,
    @Body() dto: SuspendAccountDto,
  ) {
    const organisationId = req.activeOrganisationId || req.headers['x-organisation-id'];
    return this.lifecycleService.suspendAccount(organisationId, dto.reason, userId);
  }

  @Post('lifecycle/reactivate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reactivate suspended organisation account' })
  async reactivateAccount(
    @Req() req: any,
    @CurrentUser('id') userId: string,
    @Body() dto: ReactivateAccountDto,
  ) {
    const organisationId = req.activeOrganisationId || req.headers['x-organisation-id'];
    return this.lifecycleService.reactivateAccount(organisationId, dto.reason, userId);
  }

  @Post('lifecycle/decommission')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Initiate customer decommissioning pipeline' })
  async requestDecommission(
    @Req() req: any,
    @CurrentUser('id') userId: string,
    @Body() dto: SuspendAccountDto,
  ) {
    const organisationId = req.activeOrganisationId || req.headers['x-organisation-id'];
    return this.lifecycleService.requestDecommission(organisationId, dto.reason, userId);
  }

  @Get('lifecycle/history')
  @ApiOperation({ summary: 'Retrieve immutable lifecycle transition audit trail' })
  async getLifecycleAuditHistory(@Req() req: any) {
    const organisationId = req.activeOrganisationId || req.headers['x-organisation-id'];
    return this.lifecycleService.getLifecycleAuditHistory(organisationId);
  }

  @Post('ownership/transfer')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Transfer organisation ownership with confirmation code' })
  async transferOwnership(
    @Req() req: any,
    @CurrentUser('id') userId: string,
    @Body() dto: TransferOwnershipDto,
  ) {
    const organisationId = req.activeOrganisationId || req.headers['x-organisation-id'];
    return this.lifecycleService.transferOwnership(organisationId, userId, dto);
  }
}

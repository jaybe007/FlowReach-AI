import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CommercialOnboardingService } from '../services/commercial-onboarding.service';
import { OnboardingStepDto } from '../dto/commercial-customer.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('Customer Onboarding')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('customer-onboarding')
export class CommercialOnboardingController {
  constructor(
    private readonly onboardingService: CommercialOnboardingService,
  ) {}

  @Get('progress')
  @ApiOperation({ summary: 'Get resumable customer onboarding progress' })
  async getProgress(@Req() req: any) {
    const organisationId = req.activeOrganisationId || req.headers['x-organisation-id'];
    return this.onboardingService.getOnboardingProgress(organisationId);
  }

  @Post('step')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Advance onboarding step with partial data persistence' })
  async advanceStep(
    @Req() req: any,
    @CurrentUser('id') userId: string,
    @Body() dto: OnboardingStepDto,
  ) {
    const organisationId = req.activeOrganisationId || req.headers['x-organisation-id'];
    return this.onboardingService.advanceOnboardingStep(organisationId, dto, userId);
  }

  @Post('complete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Finalize customer onboarding and activate account' })
  async completeOnboarding(
    @Req() req: any,
    @CurrentUser('id') userId: string,
  ) {
    const organisationId = req.activeOrganisationId || req.headers['x-organisation-id'];
    return this.onboardingService.completeOnboarding(organisationId, userId);
  }
}

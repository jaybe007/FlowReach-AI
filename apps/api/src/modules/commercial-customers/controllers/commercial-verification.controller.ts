import {
  Controller,
  Post,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CommercialVerificationService } from '../services/commercial-verification.service';
import { ConfirmVerificationDto } from '../dto/commercial-customer.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('Customer Verification')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('customer-verification')
export class CommercialVerificationController {
  constructor(
    private readonly verificationService: CommercialVerificationService,
  ) {}

  @Post('initiate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Initiate organisation verification with secure token' })
  async initiateVerification(
    @Req() req: any,
    @CurrentUser('id') userId: string,
  ) {
    const organisationId = req.activeOrganisationId || req.headers['x-organisation-id'];
    return this.verificationService.initiateVerification(organisationId, userId);
  }

  @Post('confirm')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Confirm verification token using constant-time comparison' })
  async confirmVerification(
    @Req() req: any,
    @CurrentUser('id') userId: string,
    @Body() dto: ConfirmVerificationDto,
  ) {
    const organisationId = req.activeOrganisationId || req.headers['x-organisation-id'];
    return this.verificationService.confirmVerification(organisationId, dto.token, userId);
  }

  @Post('revoke')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke verification status (Administrative)' })
  async revokeVerification(
    @Req() req: any,
    @CurrentUser('id') userId: string,
    @Body('reason') reason: string,
  ) {
    const organisationId = req.activeOrganisationId || req.headers['x-organisation-id'];
    return this.verificationService.revokeVerification(organisationId, reason || 'Administrative revocation', userId);
  }
}

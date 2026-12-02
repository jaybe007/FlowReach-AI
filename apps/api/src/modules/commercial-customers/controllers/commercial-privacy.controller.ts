import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CommercialPrivacyService } from '../services/commercial-privacy.service';
import { CreatePrivacyRequestDto } from '../dto/commercial-customer.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('Customer Privacy Requests')
@Controller('customer-data-requests')
export class CommercialPrivacyController {
  constructor(
    private readonly privacyService: CommercialPrivacyService,
  ) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, TenantGuard)
  @Post('export')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Submit GDPR / CCPA data export request' })
  async requestExport(
    @Req() req: any,
    @CurrentUser('id') userId: string,
    @Body() dto: CreatePrivacyRequestDto,
  ) {
    const organisationId = req.activeOrganisationId || req.headers['x-organisation-id'];
    return this.privacyService.requestDataExport(organisationId, userId, dto.auditNotes);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, TenantGuard)
  @Post('erasure')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Submit GDPR Article 17 Right to Erasure request with retention audit' })
  async requestErasure(
    @Req() req: any,
    @CurrentUser('id') userId: string,
    @Body() dto: CreatePrivacyRequestDto,
  ) {
    const organisationId = req.activeOrganisationId || req.headers['x-organisation-id'];
    return this.privacyService.requestDataErasure(organisationId, userId, dto.auditNotes);
  }

  @Get('download/:token')
  @ApiOperation({ summary: 'Download tenant-isolated customer data export with token' })
  async downloadExport(@Param('token') token: string) {
    return this.privacyService.downloadExport(token);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, TenantGuard)
  @Get()
  @ApiOperation({ summary: 'List all privacy requests for the active organisation' })
  async listRequests(@Req() req: any) {
    const organisationId = req.activeOrganisationId || req.headers['x-organisation-id'];
    return this.privacyService.listPrivacyRequests(organisationId);
  }
}

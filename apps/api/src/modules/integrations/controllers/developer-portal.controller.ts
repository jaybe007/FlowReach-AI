import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { ApiKeyService } from '../services/api-key.service';
import { OAuthServerService } from '../services/oauth-server.service';
import { ApiUsageMeterService } from '../services/api-usage-meter.service';
import {
  CreateApiKeyDto,
  RegisterOAuthClientDto,
} from '../dto/integrations.dto';

@Controller('api/developers')
@UseGuards(JwtAuthGuard, TenantGuard)
export class DeveloperPortalController {
  constructor(
    private readonly apiKeyService: ApiKeyService,
    private readonly oauthServerService: OAuthServerService,
    private readonly apiUsageMeter: ApiUsageMeterService,
  ) {}

  // =========================================================================
  // API KEY MANAGEMENT
  // =========================================================================

  @Post('api-keys')
  async createApiKey(@Req() req: any, @Body() dto: CreateApiKeyDto) {
    const result = await this.apiKeyService.createApiKey(
      req.tenantId,
      req.user.id,
      dto,
    );
    return {
      success: true,
      message: 'API Key generated successfully. Save this secret securely; it will not be displayed again.',
      data: result,
    };
  }

  @Get('api-keys')
  async listApiKeys(@Req() req: any) {
    const keys = await this.apiKeyService.listApiKeys(req.tenantId);
    return { success: true, data: keys };
  }

  @Delete('api-keys/:id')
  async revokeApiKey(@Req() req: any, @Param('id') id: string) {
    const result = await this.apiKeyService.revokeApiKey(req.tenantId, id, req.user?.id);
    return result;
  }

  // =========================================================================
  // OAUTH 2.0 APPLICATION REGISTRATION
  // =========================================================================

  @Post('apps')
  async registerApp(@Req() req: any, @Body() dto: RegisterOAuthClientDto) {
    const result = await this.oauthServerService.registerClient(
      req.tenantId,
      req.user.id,
      dto,
    );
    return {
      success: true,
      message: 'OAuth 2.0 application registered. Keep client secret confidential.',
      data: result,
    };
  }

  @Get('apps')
  async listApps(@Req() req: any) {
    const apps = await this.oauthServerService.listClients(req.tenantId);
    return { success: true, data: apps };
  }

  // =========================================================================
  // USAGE & TELEMETRY ANALYTICS
  // =========================================================================

  @Get('analytics')
  async getUsageAnalytics(
    @Req() req: any,
    @Query('hours') hours?: string,
  ) {
    const hoursNum = hours ? parseInt(hours, 10) : 24;
    const analytics = await this.apiUsageMeter.getUsageAnalytics(
      req.tenantId,
      hoursNum,
    );
    return { success: true, data: analytics };
  }
}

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
import { IntegrationMarketplaceService } from '../services/integration-marketplace.service';
import {
  InstallIntegrationDto,
  ConfigureIntegrationConnectionDto,
} from '../dto/integrations.dto';

@Controller('api/integrations/marketplace')
@UseGuards(JwtAuthGuard, TenantGuard)
export class IntegrationMarketplaceController {
  constructor(private readonly marketplaceService: IntegrationMarketplaceService) {}

  @Get('directory')
  async listDirectory(
    @Req() req: any,
    @Query('category') category?: string,
    @Query('search') search?: string,
  ) {
    const apps = await this.marketplaceService.listDirectory(
      req.tenantId,
      category,
      search,
    );
    return { success: true, data: apps };
  }

  @Get('apps/:appKey')
  async getAppDetails(@Req() req: any, @Param('appKey') appKey: string) {
    const app = await this.marketplaceService.getAppDetails(appKey, req.tenantId);
    return { success: true, data: app };
  }

  @Post('install')
  async installApp(@Req() req: any, @Body() dto: InstallIntegrationDto) {
    const installation = await this.marketplaceService.installApp(
      req.tenantId,
      req.user.id,
      dto,
    );
    return {
      success: true,
      message: 'Integration installed successfully.',
      data: installation,
    };
  }

  @Post('installations/:id/configure')
  async configureConnection(
    @Req() req: any,
    @Param('id') installationId: string,
    @Body() dto: ConfigureIntegrationConnectionDto,
  ) {
    const result = await this.marketplaceService.configureConnection(
      req.tenantId,
      installationId,
      dto,
      req.user?.id,
    );
    return {
      success: true,
      message: 'Connection credentials configured and verified.',
      data: result,
    };
  }

  @Post('installations/:id/test')
  async testConnection(
    @Req() req: any,
    @Param('id') installationId: string,
  ) {
    const result = await this.marketplaceService.testConnection(
      req.tenantId,
      installationId,
    );
    return { success: true, data: result };
  }

  @Delete('installations/:id')
  async disconnectApp(
    @Req() req: any,
    @Param('id') installationId: string,
  ) {
    return this.marketplaceService.disconnectApp(req.tenantId, installationId, req.user?.id);
  }
}

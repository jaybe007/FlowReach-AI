import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { WebhookManagementService } from '../services/webhook-management.service';
import {
  CreateWebhookEndpointDto,
  UpdateWebhookEndpointDto,
} from '../dto/integrations.dto';

@Controller('api/integrations/webhooks')
@UseGuards(JwtAuthGuard, TenantGuard)
export class WebhookManagementController {
  constructor(private readonly webhookService: WebhookManagementService) {}

  @Post('endpoints')
  async createEndpoint(
    @Req() req: any,
    @Body() dto: CreateWebhookEndpointDto,
  ) {
    const result = await this.webhookService.createEndpoint(
      req.tenantId,
      dto,
      req.user?.id,
    );
    return {
      success: true,
      message: 'Webhook endpoint registered. Store your signing secret securely.',
      data: result,
    };
  }

  @Get('endpoints')
  async listEndpoints(@Req() req: any) {
    const endpoints = await this.webhookService.listEndpoints(req.tenantId);
    return { success: true, data: endpoints };
  }

  @Patch('endpoints/:id')
  async updateEndpoint(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: UpdateWebhookEndpointDto,
  ) {
    const updated = await this.webhookService.updateEndpoint(
      req.tenantId,
      id,
      dto,
    );
    return { success: true, data: updated };
  }

  @Delete('endpoints/:id')
  async deleteEndpoint(@Req() req: any, @Param('id') id: string) {
    return this.webhookService.deleteEndpoint(req.tenantId, id, req.user?.id);
  }

  @Post('endpoints/:id/rotate-secret')
  async rotateSecret(@Req() req: any, @Param('id') id: string) {
    const result = await this.webhookService.rotateSecret(req.tenantId, id, req.user?.id);
    return {
      success: true,
      message: 'Signing secret rotated. Store the new secret securely.',
      data: result,
    };
  }

  @Get('deliveries')
  async listDeliveries(
    @Req() req: any,
    @Query('endpointId') endpointId?: string,
    @Query('limit') limit?: string,
  ) {
    const limitNum = limit ? parseInt(limit, 10) : 50;
    const deliveries = await this.webhookService.listDeliveries(
      req.tenantId,
      endpointId,
      limitNum,
    );
    return { success: true, data: deliveries };
  }

  @Post('deliveries/:id/replay')
  async replayDelivery(@Req() req: any, @Param('id') id: string) {
    return this.webhookService.replayDelivery(req.tenantId, id);
  }
}

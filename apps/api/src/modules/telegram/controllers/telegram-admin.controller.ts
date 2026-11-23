import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TelegramBotService } from '../services/telegram-bot.service';
import { TelegramAnalyticsService } from '../services/telegram-analytics.service';
import { ConfigureBotDto } from '../dto/telegram.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { PermissionCode } from '@flowreach/shared';

@ApiTags('Telegram Administration')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('telegram/admin')
export class TelegramAdminController {
  constructor(
    private readonly botService: TelegramBotService,
    private readonly analyticsService: TelegramAnalyticsService,
  ) {}

  @Post('bots')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.BOTS_MANAGE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Configure and connect a Telegram Bot for the organization' })
  async configureBot(
    @CurrentTenant() organisationId: string,
    @Body() dto: ConfigureBotDto,
  ) {
    return this.botService.configureBot(organisationId, dto);
  }

  @Get('bots')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.BOTS_READ)
  @ApiOperation({ summary: 'Get connected Telegram Bot configuration' })
  async getBot(@CurrentTenant() organisationId: string) {
    return this.botService.getBot(organisationId);
  }

  @Get('bots/:botId/health')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.BOTS_READ)
  @ApiOperation({ summary: 'Check live Telegram webhook status and error rates' })
  async getBotHealth(
    @CurrentTenant() organisationId: string,
    @Param('botId') botId: string,
  ) {
    return this.botService.getBotHealth(organisationId, botId);
  }

  @Get('analytics')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.BOTS_READ)
  @ApiOperation({ summary: 'Get Telegram usage analytics and message statistics' })
  async getAnalytics(@CurrentTenant() organisationId: string) {
    return this.analyticsService.getMetrics(organisationId);
  }
}

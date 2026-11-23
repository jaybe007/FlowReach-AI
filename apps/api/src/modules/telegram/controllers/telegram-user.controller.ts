import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PrismaService } from '../../../prisma/prisma.service';
import { TelegramAuthService } from '../services/telegram-auth.service';
import { UpdateTelegramPreferencesDto } from '../dto/telegram.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('Telegram User Integration')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('telegram/user')
export class TelegramUserController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: TelegramAuthService,
  ) {}

  @Post('linking-token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generate a short-lived token to link Telegram account' })
  async generateLinkingToken(@CurrentUser('id') userId: string) {
    return this.authService.generateLinkingToken(userId);
  }

  @Get('status')
  @ApiOperation({ summary: 'Get current user Telegram linking status and preferences' })
  async getStatus(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
  ) {
    const link = await this.prisma.telegramUserLink.findFirst({
      where: { userId },
    });

    const preferences = await this.prisma.telegramNotificationPreference.findUnique({
      where: { userId_organisationId: { userId, organisationId } },
    });

    return {
      isLinked: Boolean(link),
      telegramUser: link
        ? {
            id: link.id,
            telegramUserId: link.telegramUserId,
            username: link.telegramUsername,
            firstName: link.telegramFirstName,
            lastName: link.telegramLastName,
            linkedAt: link.linkedAt,
          }
        : null,
      preferences: preferences || {
        leadAssignments: true,
        taskReminders: true,
        pipelineChanges: true,
        discoveryCompletions: true,
        quietHoursEnabled: false,
        quietHoursStart: '22:00',
        quietHoursEnd: '07:00',
      },
    };
  }

  @Patch('preferences')
  @ApiOperation({ summary: 'Update Telegram notification preferences and quiet hours' })
  async updatePreferences(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateTelegramPreferencesDto,
  ) {
    const link = await this.prisma.telegramUserLink.findFirst({
      where: { userId },
    });

    const telegramUserId = link?.telegramUserId || 'unlinked';

    return this.prisma.telegramNotificationPreference.upsert({
      where: { userId_organisationId: { userId, organisationId } },
      create: {
        userId,
        organisationId,
        telegramUserId,
        leadAssignments: dto.leadAssignments ?? true,
        taskReminders: dto.taskReminders ?? true,
        pipelineChanges: dto.pipelineChanges ?? true,
        discoveryCompletions: dto.discoveryCompletions ?? true,
        quietHoursEnabled: dto.quietHoursEnabled ?? false,
        quietHoursStart: dto.quietHoursStart ?? '22:00',
        quietHoursEnd: dto.quietHoursEnd ?? '07:00',
      },
      update: {
        leadAssignments: dto.leadAssignments,
        taskReminders: dto.taskReminders,
        pipelineChanges: dto.pipelineChanges,
        discoveryCompletions: dto.discoveryCompletions,
        quietHoursEnabled: dto.quietHoursEnabled,
        quietHoursStart: dto.quietHoursStart,
        quietHoursEnd: dto.quietHoursEnd,
      },
    });
  }

  @Post('unlink')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Unlink Telegram account from current user' })
  async unlinkAccount(@CurrentUser('id') userId: string) {
    const link = await this.prisma.telegramUserLink.findFirst({
      where: { userId },
    });

    if (link) {
      await this.authService.unlinkAccount(link.telegramUserId);
    }

    return { success: true, message: 'Telegram account unlinked' };
  }
}

import {
  Controller,
  Post,
  Param,
  Body,
  Headers,
  HttpCode,
  HttpStatus,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PrismaService } from '../../../prisma/prisma.service';
import { TelegramBotService } from '../services/telegram-bot.service';
import { TelegramUpdateService } from '../services/telegram-update.service';
import { ITelegramUpdate } from '@flowreach/shared';

@ApiTags('Telegram Webhook')
@Controller('telegram/webhook')
export class TelegramWebhookController {
  private readonly logger = new Logger(TelegramWebhookController.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly botService: TelegramBotService,
    private readonly updateService: TelegramUpdateService,
  ) {}

  @Post(':botIdentifier')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Telegram official webhook ingress endpoint' })
  @ApiResponse({ status: 200, description: 'Telegram update accepted and processed' })
  async handleWebhookUpdate(
    @Param('botIdentifier') botIdentifier: string,
    @Headers('x-telegram-bot-api-secret-token') secretHeader: string,
    @Body() update: ITelegramUpdate,
  ) {
    if (!update || !update.update_id) {
      return { ok: true, description: 'Empty or malformed update ignored' };
    }

    // 1. Resolve Bot
    const bot = await this.prisma.telegramBot.findFirst({
      where: {
        OR: [
          { id: botIdentifier },
          { botUsername: botIdentifier },
          ...(botIdentifier === 'default' ? [{ status: 'active' }] : []),
        ],
      },
    });

    if (!bot) {
      this.logger.warn(`Webhook update received for unknown bot '${botIdentifier}'`);
      return { ok: true, description: 'Bot not recognized' };
    }

    // 2. Validate Webhook Secret Token (if bot configured a secret)
    if (bot.webhookSecret && secretHeader && bot.webhookSecret !== secretHeader) {
      this.logger.warn(`Unauthorized webhook request: secret token mismatch for bot ${bot.botUsername}`);
      throw new UnauthorizedException('Invalid Telegram webhook secret token');
    }

    // 3. Deduplicate Update (Idempotency)
    const existing = await this.prisma.telegramUpdateLog.findUnique({
      where: { updateId: BigInt(update.update_id) },
    });

    if (existing) {
      this.logger.debug(`Duplicate update #${update.update_id} ignored.`);
      return { ok: true, description: 'Update already processed' };
    }

    // 4. Log incoming update
    const updateType = update.message
      ? 'message'
      : update.callback_query
      ? 'callback_query'
      : 'other';

    await this.prisma.telegramUpdateLog.create({
      data: {
        updateId: BigInt(update.update_id),
        botId: bot.id,
        updateType,
        payload: update as any,
        status: 'processed',
      },
    });

    // 5. Update bot last update timestamp
    await this.prisma.telegramBot.update({
      where: { id: bot.id },
      data: { lastUpdateAt: new Date() },
    });

    // 6. Decrypt Bot Token & Dispatch Processing
    const { token } = await this.botService.getDecryptedToken(bot.id);
    await this.updateService.processUpdate(token, bot.id, update);

    return { ok: true };
  }
}

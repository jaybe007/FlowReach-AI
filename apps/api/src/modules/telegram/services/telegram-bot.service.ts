import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';
import { TelegramCryptoService } from './telegram-crypto.service';
import { TelegramApiService } from './telegram-api.service';
import { ConfigureBotDto } from '../dto/telegram.dto';
import { TELEGRAM_COMMANDS } from '@flowreach/shared';

@Injectable()
export class TelegramBotService {
  private readonly logger = new Logger(TelegramBotService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cryptoService: TelegramCryptoService,
    private readonly apiService: TelegramApiService,
    private readonly configService: ConfigService,
  ) {}

  async ensureDefaultBot(organisationId: string) {
    let bot = await this.prisma.telegramBot.findFirst({
      where: { organisationId, status: 'active' },
    });

    if (!bot) {
      // Check if global default bot is configured in env
      const envToken =
        this.configService.get<string>('TELEGRAM_BOT_TOKEN') || 'mock_flowreach_test_bot_token_123';
      const botUsername =
        this.configService.get<string>('TELEGRAM_BOT_USERNAME') || 'FlowReachAIBot';
      const botName =
        this.configService.get<string>('TELEGRAM_BOT_NAME') || 'FlowReach AI Business Assistant';

      const { encryptedToken, tokenIv } = this.cryptoService.encryptToken(envToken);
      const webhookSecret = this.cryptoService.generateWebhookSecret();

      const webhookBase =
        this.configService.get<string>('API_PUBLIC_URL') ||
        this.configService.get<string>('APP_URL') ||
        'http://localhost:3000';
      const webhookUrl = `${webhookBase}/api/v1/telegram/webhook/default`;

      this.logger.log(`Provisioning default Telegram bot for org ${organisationId} (@${botUsername})`);

      bot = await this.prisma.telegramBot.create({
        data: {
          organisationId,
          botName,
          botUsername,
          encryptedToken,
          tokenIv,
          webhookUrl,
          webhookSecret,
          status: 'active',
        },
      });

      // Register default commands with Telegram
      await this.apiService.setMyCommands(
        envToken,
        TELEGRAM_COMMANDS.map((c) => ({ command: c.command, description: c.description })),
      );
    }

    return bot;
  }

  async configureBot(organisationId: string, dto: ConfigureBotDto) {
    // 1. Validate token with Telegram getMe
    const meRes = await this.apiService.getMe(dto.botToken);
    if (!meRes.ok || !meRes.result) {
      throw new BadRequestException(
        `Invalid Telegram Bot token: ${meRes.description || 'Could not verify with Telegram'}`,
      );
    }

    const verifiedUsername = meRes.result.username || dto.botUsername;

    // 2. Encrypt token
    const { encryptedToken, tokenIv } = this.cryptoService.encryptToken(dto.botToken);
    const webhookSecret = this.cryptoService.generateWebhookSecret();

    // 3. Resolve Webhook URL
    const webhookBase =
      dto.webhookUrl ||
      this.configService.get<string>('API_PUBLIC_URL') ||
      'https://api.flowreach.ai';
    const finalWebhookUrl = `${webhookBase}/api/v1/telegram/webhook/${verifiedUsername}`;

    // 4. Upsert Bot Record
    const bot = await this.prisma.telegramBot.upsert({
      where: { botUsername: verifiedUsername },
      create: {
        organisationId,
        botName: dto.botName,
        botUsername: verifiedUsername,
        encryptedToken,
        tokenIv,
        webhookUrl: finalWebhookUrl,
        webhookSecret,
        status: 'active',
      },
      update: {
        botName: dto.botName,
        encryptedToken,
        tokenIv,
        webhookUrl: finalWebhookUrl,
        webhookSecret,
        status: 'active',
        lastError: null,
      },
    });

    // 5. Register Webhook with Telegram
    await this.apiService.setWebhook(dto.botToken, finalWebhookUrl, webhookSecret);

    // 6. Register Bot Commands
    await this.apiService.setMyCommands(
      dto.botToken,
      TELEGRAM_COMMANDS.map((c) => ({ command: c.command, description: c.description })),
    );

    return {
      id: bot.id,
      organisationId: bot.organisationId,
      botName: bot.botName,
      botUsername: bot.botUsername,
      webhookUrl: bot.webhookUrl,
      status: bot.status,
      createdAt: bot.createdAt,
    };
  }

  async getBot(organisationId: string, botId?: string) {
    const bot = botId
      ? await this.prisma.telegramBot.findFirst({
          where: { id: botId, organisationId },
        })
      : await this.ensureDefaultBot(organisationId);

    if (!bot) {
      throw new NotFoundException(`Telegram Bot not found for organisation '${organisationId}'`);
    }

    return {
      id: bot.id,
      organisationId: bot.organisationId,
      botName: bot.botName,
      botUsername: bot.botUsername,
      webhookUrl: bot.webhookUrl,
      status: bot.status,
      lastUpdateAt: bot.lastUpdateAt,
      lastError: bot.lastError,
      createdAt: bot.createdAt,
    };
  }

  async getDecryptedToken(botId: string): Promise<{ token: string; bot: any }> {
    const bot = await this.prisma.telegramBot.findUnique({
      where: { id: botId },
    });

    if (!bot) {
      throw new NotFoundException(`Telegram Bot '${botId}' not found`);
    }

    const token = this.cryptoService.decryptToken(bot.encryptedToken, bot.tokenIv);
    return { token, bot };
  }

  async getBotHealth(organisationId: string, botId: string) {
    const { token, bot } = await this.getDecryptedToken(botId);
    if (bot.organisationId !== organisationId) {
      throw new NotFoundException(`Bot '${botId}' not found in organisation`);
    }

    const info = await this.apiService.getWebhookInfo(token);
    return {
      botId: bot.id,
      botUsername: bot.botUsername,
      status: bot.status,
      webhookUrl: bot.webhookUrl,
      lastUpdateAt: bot.lastUpdateAt,
      lastError: bot.lastError,
      telegramWebhookStatus: info.result || info,
    };
  }
}

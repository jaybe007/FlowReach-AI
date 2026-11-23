import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '../../prisma/prisma.module';
import { CrmModule } from '../crm/crm.module';
import { DiscoveryModule } from '../discovery/discovery.module';

// Controllers
import { TelegramWebhookController } from './controllers/telegram-webhook.controller';
import { TelegramAdminController } from './controllers/telegram-admin.controller';
import { TelegramUserController } from './controllers/telegram-user.controller';

// Services
import { TelegramCryptoService } from './services/telegram-crypto.service';
import { TelegramApiService } from './services/telegram-api.service';
import { TelegramBotService } from './services/telegram-bot.service';
import { TelegramAuthService } from './services/telegram-auth.service';
import { TelegramCommandService } from './services/telegram-command.service';
import { TelegramAiAssistantService } from './services/telegram-ai-assistant.service';
import { TelegramUpdateService } from './services/telegram-update.service';
import { TelegramNotificationService } from './services/telegram-notification.service';
import { TelegramAnalyticsService } from './services/telegram-analytics.service';

@Module({
  imports: [PrismaModule, ConfigModule, CrmModule, DiscoveryModule],
  controllers: [
    TelegramWebhookController,
    TelegramAdminController,
    TelegramUserController,
  ],
  providers: [
    TelegramCryptoService,
    TelegramApiService,
    TelegramBotService,
    TelegramAuthService,
    TelegramCommandService,
    TelegramAiAssistantService,
    TelegramUpdateService,
    TelegramNotificationService,
    TelegramAnalyticsService,
  ],
  exports: [
    TelegramCryptoService,
    TelegramApiService,
    TelegramBotService,
    TelegramAuthService,
    TelegramCommandService,
    TelegramAiAssistantService,
    TelegramUpdateService,
    TelegramNotificationService,
    TelegramAnalyticsService,
  ],
})
export class TelegramModule {}

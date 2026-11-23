import { Test, TestingModule } from '@nestjs/testing';
import { TelegramWebhookController } from './telegram-webhook.controller';
import { TelegramBotService } from '../services/telegram-bot.service';
import { TelegramUpdateService } from '../services/telegram-update.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { UnauthorizedException } from '@nestjs/common';

describe('TelegramWebhookController', () => {
  let controller: TelegramWebhookController;
  let prisma: any;
  let botService: any;
  let updateService: any;

  const mockBot = {
    id: 'bot-1',
    botUsername: 'FlowReachAIBot',
    webhookSecret: 'verified-webhook-secret-token-32b',
    status: 'active',
  };

  const mockUpdate = {
    update_id: 88990011,
    message: {
      message_id: 101,
      from: { id: 984128501, first_name: 'Amara' },
      chat: { id: 984128501, type: 'private' },
      date: 1732356000,
      text: '/dashboard',
    },
  };

  beforeEach(async () => {
    prisma = {
      telegramBot: {
        findFirst: jest.fn().mockImplementation(({ where }) => {
          if (where.OR) return Promise.resolve(mockBot);
          return Promise.resolve(null);
        }),
        update: jest.fn().mockResolvedValue(mockBot),
      },
      telegramUpdateLog: {
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({ id: 'log-1' }),
      },
    };

    botService = {
      getDecryptedToken: jest.fn().mockResolvedValue({ token: 'mock-bot-token', bot: mockBot }),
    };

    updateService = {
      processUpdate: jest.fn().mockResolvedValue({ processed: true }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [TelegramWebhookController],
      providers: [
        { provide: PrismaService, useValue: prisma },
        { provide: TelegramBotService, useValue: botService },
        { provide: TelegramUpdateService, useValue: updateService },
      ],
    }).compile();

    controller = module.get<TelegramWebhookController>(TelegramWebhookController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('handleWebhookUpdate', () => {
    it('should accept valid update with matching secret token and dispatch processing', async () => {
      const res = await controller.handleWebhookUpdate(
        'FlowReachAIBot',
        'verified-webhook-secret-token-32b',
        mockUpdate as any,
      );

      expect(res.ok).toBe(true);
      expect(prisma.telegramUpdateLog.create).toHaveBeenCalled();
      expect(updateService.processUpdate).toHaveBeenCalled();
    });

    it('should reject update if webhook secret token mismatches', async () => {
      await expect(
        controller.handleWebhookUpdate(
          'FlowReachAIBot',
          'invalid-secret-token',
          mockUpdate as any,
        ),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should prevent duplicate processing if updateId was already ingested', async () => {
      prisma.telegramUpdateLog.findUnique.mockResolvedValueOnce({ id: 'existing-log' });

      const res = await controller.handleWebhookUpdate(
        'FlowReachAIBot',
        'verified-webhook-secret-token-32b',
        mockUpdate as any,
      );

      expect(res.ok).toBe(true);
      expect(res.description).toContain('already processed');
      expect(updateService.processUpdate).not.toHaveBeenCalled();
    });
  });
});

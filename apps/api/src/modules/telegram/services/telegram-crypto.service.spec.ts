import { Test, TestingModule } from '@nestjs/testing';
import { TelegramCryptoService } from './telegram-crypto.service';
import { ConfigService } from '@nestjs/config';

describe('TelegramCryptoService', () => {
  let service: TelegramCryptoService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TelegramCryptoService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockImplementation((key: string) => {
              if (key === 'TELEGRAM_CRYPTO_KEY') return 'test-master-crypto-secret-key-32b!';
              return undefined;
            }),
          },
        },
      ],
    }).compile();

    service = module.get<TelegramCryptoService>(TelegramCryptoService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should encrypt and decrypt BotFather API tokens without data corruption', () => {
    const sampleToken = '7788990011:AAHhJkLlMmNnOoPpQqRrSsTtUuVvWwXxYyZz';
    const { encryptedToken, tokenIv } = service.encryptToken(sampleToken);

    expect(encryptedToken).toBeDefined();
    expect(tokenIv).toBeDefined();
    expect(encryptedToken).not.toEqual(sampleToken);

    const decrypted = service.decryptToken(encryptedToken, tokenIv);
    expect(decrypted).toEqual(sampleToken);
  });

  it('should generate high-entropy webhook secrets and linking tokens', () => {
    const secret = service.generateWebhookSecret();
    const token = service.generateLinkingToken();

    expect(secret).toBeDefined();
    expect(secret.length).toBe(64); // 32 bytes hex
    expect(token).toBeDefined();
    expect(token.length).toBe(32); // 16 bytes hex
  });
});

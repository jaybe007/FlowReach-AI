import { Test, TestingModule } from '@nestjs/testing';
import { MarketingPersonalisationService } from './marketing-personalisation.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { MARKETING_CHANNEL } from '@flowreach/shared';

describe('MarketingPersonalisationService', () => {
  let service: MarketingPersonalisationService;

  const mockPrisma = {
    marketingContentTemplate: {
      create: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MarketingPersonalisationService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<MarketingPersonalisationService>(MarketingPersonalisationService);
  });

  describe('renderTemplate', () => {
    it('should interpolate variables accurately', () => {
      const template = 'Hello {{first_name}}, welcome to {{company_name}}!';
      const context = { first_name: 'John', company_name: 'Acme Corp' };
      const output = service.renderTemplate(template, context);
      expect(output).toBe('Hello John, welcome to Acme Corp!');
    });

    it('should use inline fallback when token is missing', () => {
      const template = 'Dear {{first_name|Valued Partner}}, your report is ready.';
      const context = {};
      const output = service.renderTemplate(template, context);
      expect(output).toBe('Dear Valued Partner, your report is ready.');
    });

    it('should sanitize HTML entities to prevent XSS injection', () => {
      const template = 'Welcome {{first_name}}';
      const context = { first_name: '<script>alert(1)</script>' };
      const output = service.renderTemplate(template, context);
      expect(output).toBe('Welcome &lt;script&gt;alert(1)&lt;/script&gt;');
    });
  });

  describe('validateLengthLimit', () => {
    it('should validate SMS within 160 characters', () => {
      const shortText = 'Your OTP is 123456. Valid for 5 mins.';
      expect(service.validateLengthLimit(MARKETING_CHANNEL.SMS, shortText).valid).toBe(true);

      const longText = 'A'.repeat(165);
      expect(service.validateLengthLimit(MARKETING_CHANNEL.SMS, longText).valid).toBe(false);
    });
  });
});

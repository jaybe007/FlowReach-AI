import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { QueueProducerService } from './queue-producer.service';
import { EmailService } from '../email/email.service';

describe('QueueProducerService (Background Jobs Foundation)', () => {
  let service: QueueProducerService;
  let emailService: any;

  beforeEach(async () => {
    emailService = {
      sendEmail: jest.fn().mockResolvedValue({
        success: true,
        messageId: 'msg-123',
        provider: 'development',
        queued: false,
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QueueProducerService,
        {
          provide: ConfigService,
          useValue: { get: jest.fn() },
        },
        { provide: EmailService, useValue: emailService },
      ],
    }).compile();

    service = module.get<QueueProducerService>(QueueProducerService);
  });

  it('should enqueue and process email job successfully', async () => {
    const res = await service.enqueueEmail({
      to: 'client@example.com',
      subject: 'Welcome to FlowReach AI',
      template: 'welcome',
      variables: { firstName: 'Ade' },
    });

    expect(res.status).toBe('completed');
    expect(res.jobId).toBeDefined();
    expect(emailService.sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'client@example.com',
        template: 'welcome',
      }),
    );
  });
});

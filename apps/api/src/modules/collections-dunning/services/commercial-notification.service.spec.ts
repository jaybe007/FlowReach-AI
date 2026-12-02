import { NotFoundException } from '@nestjs/common';
import { CommercialNotificationService } from './commercial-notification.service';

describe('CommercialNotificationService', () => {
  it('enforces idempotencyKey deduplication without invoking EmailService twice', async () => {
    const existingLog = {
      id: 'notif-1',
      idempotencyKey: 'renewal:sched-1:window:7d',
      status: 'SENT',
    };
    const mockPrisma: any = {
      commercialNotificationLog: {
        findUnique: jest.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(existingLog),
        create: jest.fn(({ data }) => Promise.resolve({ id: 'notif-1', ...data })),
      },
      billingProfile: {
        findUnique: jest.fn().mockResolvedValue({ billingEmail: 'finance@acme.test' }),
      },
      commercialCustomerProfile: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
    };
    const mockEmailService: any = {
      sendEmail: jest.fn().mockResolvedValue({
        success: true,
        messageId: 'msg-1',
        provider: 'development',
        queued: false,
      }),
    };

    const service = new CommercialNotificationService(mockPrisma, mockEmailService);

    const first = await service.dispatch({
      organisationId: 'org-1',
      eventType: 'RENEWAL_UPCOMING_7D',
      channel: 'EMAIL',
      subject: 'Upcoming Renewal',
      bodyPreview: 'Your plan renews soon.',
      idempotencyKey: 'renewal:sched-1:window:7d',
    });
    expect(first.deduplicated).toBe(false);
    expect(first.notification.status).toBe('SENT');
    expect(mockEmailService.sendEmail).toHaveBeenCalledTimes(1);

    const second = await service.dispatch({
      organisationId: 'org-1',
      eventType: 'RENEWAL_UPCOMING_7D',
      channel: 'EMAIL',
      subject: 'Upcoming Renewal',
      bodyPreview: 'Your plan renews soon.',
      idempotencyKey: 'renewal:sched-1:window:7d',
    });
    expect(second.deduplicated).toBe(true);
    expect(mockEmailService.sendEmail).toHaveBeenCalledTimes(1);
    expect(mockPrisma.commercialNotificationLog.create).toHaveBeenCalledTimes(1);
  });

  it('records FAILED status gracefully when SMTP provider rejects without throwing', async () => {
    const mockPrisma: any = {
      commercialNotificationLog: {
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn(({ data }) => Promise.resolve({ id: 'notif-2', ...data })),
      },
    };
    const mockEmailService: any = {
      sendEmail: jest.fn().mockRejectedValue(new Error('SMTP connection timeout')),
    };

    const service = new CommercialNotificationService(mockPrisma, mockEmailService);
    const res = await service.dispatch({
      organisationId: 'org-1',
      eventType: 'PAYMENT_FAILED_RETRY',
      channel: 'EMAIL',
      recipientEmail: 'billing@acme.test',
      subject: 'Payment Failed',
      bodyPreview: 'Retry scheduled.',
    });

    expect(res.notification.status).toBe('FAILED');
    expect(res.notification.errorMessage).toContain('SMTP connection timeout');
  });

  it('enforces strict tenant ownership when marking notifications read', async () => {
    const mockPrisma: any = {
      commercialNotificationLog: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'notif-99',
          organisationId: 'org-other',
          readAt: null,
        }),
        update: jest.fn(),
      },
    };

    const service = new CommercialNotificationService(mockPrisma);

    await expect(service.markAsRead('org-1', 'notif-99')).rejects.toThrow(NotFoundException);
    expect(mockPrisma.commercialNotificationLog.update).not.toHaveBeenCalled();
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { CommercialVerificationService } from './commercial-verification.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { CUSTOMER_VERIFICATION_STATUS } from '@flowreach/shared';
import { BadRequestException } from '@nestjs/common';
import * as crypto from 'crypto';

describe('CommercialVerificationService', () => {
  let service: CommercialVerificationService;
  let prisma: any;
  let auditService: any;

  beforeEach(async () => {
    prisma = {
      commercialCustomerProfile: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };

    auditService = {
      log: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommercialVerificationService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: auditService },
      ],
    }).compile();

    service = module.get<CommercialVerificationService>(CommercialVerificationService);
  });

  it('should generate an expiring verification token and store its SHA-256 hash', async () => {
    prisma.commercialCustomerProfile.findUnique.mockResolvedValue({
      id: 'prof-1',
      organisationId: 'org-1',
      verificationStatus: CUSTOMER_VERIFICATION_STATUS.PENDING,
    });

    prisma.commercialCustomerProfile.update.mockResolvedValue({
      id: 'prof-1',
      organisationId: 'org-1',
      verificationStatus: CUSTOMER_VERIFICATION_STATUS.IN_REVIEW,
    });

    const res = await service.initiateVerification('org-1', 'user-1');

    expect(res.verificationStatus).toBe(CUSTOMER_VERIFICATION_STATUS.IN_REVIEW);
    expect(res.token).toBeDefined();
    expect(res.token).toHaveLength(64); // 32 bytes hex
    expect(prisma.commercialCustomerProfile.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          verificationStatus: CUSTOMER_VERIFICATION_STATUS.IN_REVIEW,
          verificationTokenHash: expect.any(String),
        }),
      }),
    );
  });

  it('should confirm verification successfully with valid token', async () => {
    const rawToken = 'abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890';
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    prisma.commercialCustomerProfile.findUnique.mockResolvedValue({
      id: 'prof-1',
      organisationId: 'org-1',
      verificationStatus: CUSTOMER_VERIFICATION_STATUS.IN_REVIEW,
      verificationTokenHash: tokenHash,
      verificationTokenExpiresAt: new Date(Date.now() + 100000), // in the future
    });

    prisma.commercialCustomerProfile.update.mockResolvedValue({
      id: 'prof-1',
      organisationId: 'org-1',
      verificationStatus: CUSTOMER_VERIFICATION_STATUS.VERIFIED,
      verifiedAt: new Date(),
    });

    const res = await service.confirmVerification('org-1', rawToken, 'user-1');

    expect(res.verificationStatus).toBe(CUSTOMER_VERIFICATION_STATUS.VERIFIED);
    expect(prisma.commercialCustomerProfile.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          verificationStatus: CUSTOMER_VERIFICATION_STATUS.VERIFIED,
          verificationTokenHash: null, // invalidated
        }),
      }),
    );
  });

  it('should reject verification if token has expired', async () => {
    const rawToken = 'abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890';
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    prisma.commercialCustomerProfile.findUnique.mockResolvedValue({
      id: 'prof-1',
      organisationId: 'org-1',
      verificationStatus: CUSTOMER_VERIFICATION_STATUS.IN_REVIEW,
      verificationTokenHash: tokenHash,
      verificationTokenExpiresAt: new Date(Date.now() - 1000), // in the past
    });

    await expect(service.confirmVerification('org-1', rawToken, 'user-1')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('should reject verification if token hash does not match', async () => {
    const rawToken = 'correct-token-abcdef1234567890abcdef1234567890abcdef1234567890';
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    prisma.commercialCustomerProfile.findUnique.mockResolvedValue({
      id: 'prof-1',
      organisationId: 'org-1',
      verificationStatus: CUSTOMER_VERIFICATION_STATUS.IN_REVIEW,
      verificationTokenHash: tokenHash,
      verificationTokenExpiresAt: new Date(Date.now() + 100000),
    });

    const wrongToken = 'wrong-token-1234567890abcdef1234567890abcdef1234567890abcdef12';

    await expect(service.confirmVerification('org-1', wrongToken, 'user-1')).rejects.toThrow(
      BadRequestException,
    );
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { GlobalAuditGovernanceService } from './global-audit-governance.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('GlobalAuditGovernanceService', () => {
  let service: GlobalAuditGovernanceService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      globalAuditRecord: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GlobalAuditGovernanceService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<GlobalAuditGovernanceService>(GlobalAuditGovernanceService);
  });

  it('should log an audit event with HMAC-SHA256 signature hash', async () => {
    prisma.globalAuditRecord.create.mockImplementation((args: any) => ({
      id: 'audit-01',
      ...args.data,
    }));

    const record = await service.logAuditEvent({
      tenantId: 'tenant-01',
      enterpriseGroupId: 'grp-01',
      userId: 'user-01',
      actionCategory: 'WHITE_LABEL',
      actionType: 'BRANDING_CONFIGURED',
      resourceId: 'wl-01',
    });

    expect(record.id).toBe('audit-01');
    expect(record.signatureHash).toBeDefined();
    expect(record.signatureHash.length).toBe(64); // SHA-256 hex string
    expect(prisma.globalAuditRecord.create).toHaveBeenCalled();
  });

  it('should verify signature integrity and confirm genuine record', async () => {
    const fixedTimestamp = new Date('2026-11-24T12:00:00.000Z');
    // Precompute expected HMAC
    const crypto = require('crypto');
    const secret = process.env.AUDIT_HMAC_SECRET || 'fr_audit_master_secret_2026';
    const message = 'tenant-01:grp-01:user-01:WHITE_LABEL:BRANDING_CONFIGURED:wl-01:2026-11-24T12:00:00.000Z';
    const signatureHash = crypto.createHmac('sha256', secret).update(message).digest('hex');

    prisma.globalAuditRecord.findUnique.mockResolvedValue({
      id: 'audit-01',
      tenantId: 'tenant-01',
      enterpriseGroupId: 'grp-01',
      userId: 'user-01',
      actionCategory: 'WHITE_LABEL',
      actionType: 'BRANDING_CONFIGURED',
      resourceId: 'wl-01',
      timestamp: fixedTimestamp,
      signatureHash,
    });

    const isValid = await service.verifyAuditSignature('audit-01');
    expect(isValid).toBe(true);
  });
});

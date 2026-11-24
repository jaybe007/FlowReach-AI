import { Test, TestingModule } from '@nestjs/testing';
import { CustomDomainEngineService } from './custom-domain-engine.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';

describe('CustomDomainEngineService', () => {
  let service: CustomDomainEngineService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      customDomain: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        findMany: jest.fn(),
      },
      domainVerificationRecord: {
        create: jest.fn(),
        update: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CustomDomainEngineService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<CustomDomainEngineService>(CustomDomainEngineService);
  });

  it('should register custom domain and generate TXT and CNAME verification tokens', async () => {
    prisma.customDomain.findUnique
      .mockResolvedValueOnce(null) // No existing domain
      .mockResolvedValueOnce({
        id: 'dom-01',
        domainName: 'crm.apexholdings.co.uk',
        status: 'pending_verification',
        verifications: [
          { verificationType: 'TXT', recordHost: '_fr-verify.crm.apexholdings.co.uk' },
          { verificationType: 'CNAME', recordHost: 'crm.apexholdings.co.uk' },
        ],
      });

    prisma.customDomain.create.mockResolvedValue({
      id: 'dom-01',
      organisationId: 'org-01',
      domainName: 'crm.apexholdings.co.uk',
    });

    const domain = await service.registerDomain('org-01', 'crm.apexholdings.co.uk');
    expect(domain?.domainName).toBe('crm.apexholdings.co.uk');
    expect(prisma.domainVerificationRecord.create).toHaveBeenCalledTimes(2);
  });

  it('should prevent domain takeover when domain already registered by another organisation', async () => {
    prisma.customDomain.findUnique.mockResolvedValue({
      id: 'dom-existing',
      domainName: 'crm.victim.com',
      organisationId: 'org-victim',
    });

    await expect(
      service.registerDomain('org-attacker', 'crm.victim.com'),
    ).rejects.toThrow(BadRequestException);
  });

  it('should verify domain when DNS challenge checks succeed', async () => {
    prisma.customDomain.findUnique.mockResolvedValue({
      id: 'dom-01',
      domainName: 'crm.apexholdings.co.uk',
      verifications: [
        { id: 'rec-01', verificationType: 'TXT' },
        { id: 'rec-02', verificationType: 'CNAME' },
      ],
    });
    prisma.customDomain.update.mockResolvedValue({
      id: 'dom-01',
      domainName: 'crm.apexholdings.co.uk',
      status: 'verified',
      sslStatus: 'ssl_provisioning',
    });

    const result = await service.verifyDomain('dom-01');
    expect(result.status).toBe('verified');
    expect(prisma.domainVerificationRecord.update).toHaveBeenCalledTimes(2);
  });

  it('should update SSL status to issued and mark domain active', async () => {
    prisma.customDomain.update.mockResolvedValue({
      id: 'dom-01',
      status: 'active',
      sslStatus: 'issued',
    });

    const result = await service.updateSslStatus('dom-01', 'issued', new Date());
    expect(result.status).toBe('active');
    expect(result.sslStatus).toBe('issued');
  });
});

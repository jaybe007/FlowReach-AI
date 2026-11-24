import { Test, TestingModule } from '@nestjs/testing';
import { TenantProvisioningService } from './tenant-provisioning.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('TenantProvisioningService', () => {
  let service: TenantProvisioningService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      tenantProvisioningJob: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        findMany: jest.fn(),
      },
      organisation: {
        create: jest.fn(),
        update: jest.fn(),
      },
      resellerCustomerAssignment: {
        create: jest.fn(),
      },
      organisationHierarchy: {
        create: jest.fn(),
      },
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
      organisationMember: {
        upsert: jest.fn(),
      },
      salesPipeline: {
        create: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TenantProvisioningService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<TenantProvisioningService>(TenantProvisioningService);
  });

  it('should initialize a tenant provisioning job with queued status', async () => {
    prisma.tenantProvisioningJob.findUnique.mockResolvedValue(null);
    prisma.tenantProvisioningJob.create.mockResolvedValue({
      id: 'job-01',
      jobKey: 'JOB-TEST-123',
      organisationName: 'Apex West Africa Ltd',
      adminEmail: 'admin@apexwa.com',
      currentStep: 1,
      totalSteps: 10,
      status: 'queued',
    });

    const job = await service.startProvisioning({
      jobKey: 'JOB-TEST-123',
      organisationName: 'Apex West Africa Ltd',
      adminEmail: 'admin@apexwa.com',
      countryCode: 'NG',
      selectedPlan: 'ENTERPRISE',
    });

    expect(job.id).toBe('job-01');
    expect(job.status).toBe('queued');
    expect(job.totalSteps).toBe(10);
  });

  it('should return existing job if jobKey matches (idempotency)', async () => {
    prisma.tenantProvisioningJob.findUnique.mockResolvedValue({
      id: 'job-existing',
      jobKey: 'JOB-EXISTING-KEY',
      status: 'completed',
    });

    const job = await service.startProvisioning({
      jobKey: 'JOB-EXISTING-KEY',
      organisationName: 'Any Name',
      adminEmail: 'admin@any.com',
    });

    expect(job.id).toBe('job-existing');
    expect(prisma.tenantProvisioningJob.create).not.toHaveBeenCalled();
  });
});

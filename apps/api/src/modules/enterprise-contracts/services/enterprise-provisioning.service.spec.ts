import {
  BadRequestException,
  ForbiddenException,
  PreconditionFailedException,
} from '@nestjs/common';
import { ContractsAdminController } from '../controllers/contracts-admin.controller';
import { EnterpriseProvisioningService } from './enterprise-provisioning.service';

describe('EnterpriseProvisioningService & ContractsAdminController Security', () => {
  const createActiveContract = () => ({
    id: 'ctr-1',
    contractNumber: 'CTR-202612-AAA111',
    organisationId: 'org-1',
    title: 'Global Enterprise MSA',
    status: 'ACTIVE',
    effectiveDate: new Date('2026-12-01T00:00:00Z'),
    terminationDate: new Date('2027-12-01T00:00:00Z'),
    deploymentTopology: 'PRIVATE_VPC',
    seatQuota: 100,
    monthlyExecutionQuota: BigInt(2000000),
    maxConcurrency: 50,
    enterpriseLicenceId: null,
    organisation: { id: 'org-1', name: 'Global Corp' },
  });

  it('rejects provisioning non-ACTIVE contracts and enforces completed-order idempotency', async () => {
    const mockPrisma: any = {
      commercialContract: {
        findUnique: jest.fn().mockResolvedValueOnce({
          id: 'ctr-draft',
          contractNumber: 'CTR-DRAFT',
          status: 'DRAFT',
        }),
      },
      enterpriseProvisioningOrder: {
        findFirst: jest.fn(),
      },
    };

    const service = new EnterpriseProvisioningService(mockPrisma);
    await expect(service.provisionContract('ctr-draft', {})).rejects.toThrow(BadRequestException);

    mockPrisma.commercialContract.findUnique.mockResolvedValueOnce(createActiveContract());
    mockPrisma.enterpriseProvisioningOrder.findFirst.mockResolvedValueOnce({
      id: 'ord-1',
      orderCode: 'PRV-202612-111222',
      status: 'COMPLETED',
      monthlyExecutionQuotaAllocated: BigInt(2000000),
    });

    const repeat = await service.provisionContract('ctr-1', {});
    expect(repeat.alreadyProvisioned).toBe(true);
    expect(repeat.order.orderCode).toBe('PRV-202612-111222');
  });

  it('upserts EnterpriseWorkflowQuota, links issued licence & gracefully degrades when signing key is missing', async () => {
    const mockPrisma: any = {
      commercialContract: {
        findUnique: jest.fn().mockResolvedValue(createActiveContract()),
        update: jest.fn().mockResolvedValue({}),
      },
      enterpriseProvisioningOrder: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn(({ data }) => Promise.resolve({ id: 'ord-new', ...data })),
      },
      enterpriseWorkflowQuota: {
        upsert: jest.fn().mockResolvedValue({}),
      },
    };
    const mockLicenceService: any = {
      issueLicence: jest
        .fn()
        .mockResolvedValueOnce({ id: 'lic-99', licenceKey: 'FLR-ENT-AAAA-BBBB-CCCC-DDDD' })
        .mockRejectedValueOnce(new PreconditionFailedException('No active signing key')),
    };

    const service = new EnterpriseProvisioningService(mockPrisma, mockLicenceService);

    // Run 1: licence issued successfully
    const res1 = await service.provisionContract('ctr-1', { targetRegion: 'eu-west-1' }, 'admin-1');
    expect(res1.alreadyProvisioned).toBe(false);
    expect(res1.order.quotaProvisioned).toBe(true);
    expect(res1.order.licenceProvisioned).toBe(true);
    expect(res1.order.issuedLicenceId).toBe('lic-99');
    expect(mockPrisma.enterpriseWorkflowQuota.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { organisationId: 'org-1' },
        update: expect.objectContaining({
          monthlyExecutionLimit: 2000000,
          maxConcurrentRuns: 50,
        }),
      }),
    );
    expect(mockPrisma.commercialContract.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { enterpriseLicenceId: 'lic-99' },
      }),
    );

    // Run 2: missing signing key handled gracefully with quota still provisioned
    const res2 = await service.provisionContract('ctr-1', {}, 'admin-1');
    expect(res2.order.quotaProvisioned).toBe(true);
    expect(res2.order.licenceProvisioned).toBe(false);
    expect(res2.order.checklistJson).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          step: 'ENTERPRISE_LICENCE_ISSUANCE',
          status: 'LICENCE_PENDING_SIGNING_KEY',
        }),
      ]),
    );
  });

  it('blocks non-super-admin actors at ContractsAdminController boundary', async () => {
    const controller = new ContractsAdminController({} as any, {} as any);

    await expect(
      controller.getOverview({ id: 'tenant-owner-1', isSuperAdmin: false }),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      controller.provision({ id: 'org-admin-1', isSuperAdmin: false }, 'ctr-1', {}),
    ).rejects.toThrow(ForbiddenException);
  });
});

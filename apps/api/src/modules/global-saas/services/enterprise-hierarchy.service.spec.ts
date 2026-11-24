import { Test, TestingModule } from '@nestjs/testing';
import { EnterpriseHierarchyService } from './enterprise-hierarchy.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

describe('EnterpriseHierarchyService', () => {
  let service: EnterpriseHierarchyService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      enterpriseGroup: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
      organisationHierarchy: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
      organisationUnit: {
        findUnique: jest.fn(),
        create: jest.fn(),
        findMany: jest.fn(),
      },
      organisationUnitMembership: {
        upsert: jest.fn(),
      },
      organisationMember: {
        findFirst: jest.fn(),
      },
      user: {
        findUnique: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EnterpriseHierarchyService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<EnterpriseHierarchyService>(EnterpriseHierarchyService);
  });

  it('should create an enterprise group and link root parent org', async () => {
    prisma.enterpriseGroup.findUnique.mockResolvedValue(null);
    prisma.enterpriseGroup.create.mockResolvedValue({
      id: 'grp-01',
      name: 'Apex Holdings Global',
      slug: 'apex-holdings',
      ownerUserId: 'user-01',
      parentOrgId: 'org-parent-01',
    });
    prisma.organisationHierarchy.create.mockResolvedValue({
      id: 'hier-01',
      enterpriseGroupId: 'grp-01',
      parentOrgId: 'org-parent-01',
      childOrgId: 'org-parent-01',
      relationshipType: 'parent',
    });

    const result = await service.createEnterpriseGroup(
      'user-01',
      'Apex Holdings Global',
      'apex-holdings',
      'org-parent-01',
    );

    expect(result.id).toBe('grp-01');
    expect(prisma.enterpriseGroup.create).toHaveBeenCalled();
    expect(prisma.organisationHierarchy.create).toHaveBeenCalled();
  });

  it('should reject creating enterprise group if slug already exists', async () => {
    prisma.enterpriseGroup.findUnique.mockResolvedValue({ id: 'existing-grp' });

    await expect(
      service.createEnterpriseGroup('user-01', 'Duplicate Group', 'duplicate-slug'),
    ).rejects.toThrow(BadRequestException);
  });

  it('should add a subsidiary under an enterprise group', async () => {
    prisma.enterpriseGroup.findUnique.mockResolvedValue({ id: 'grp-01' });
    prisma.organisationHierarchy.findUnique.mockResolvedValue(null);
    prisma.organisationHierarchy.create.mockResolvedValue({
      id: 'hier-02',
      enterpriseGroupId: 'grp-01',
      parentOrgId: 'org-parent-01',
      childOrgId: 'org-child-01',
      relationshipType: 'subsidiary',
      ownershipPercentage: new Prisma.Decimal(100.0),
    });

    const result = await service.addSubsidiary('grp-01', 'org-parent-01', 'org-child-01');
    expect(result.childOrgId).toBe('org-child-01');
  });

  it('should create an organisation unit and assign manager', async () => {
    prisma.organisationUnit.findUnique.mockResolvedValue(null);
    prisma.organisationUnit.create.mockResolvedValue({
      id: 'unit-01',
      organisationId: 'org-01',
      unitType: 'branch',
      name: 'Lagos Branch',
      code: 'BRANCH-LOS-01',
      countryCode: 'NG',
      managerUserId: 'mgr-01',
    });
    prisma.organisationUnitMembership.upsert.mockResolvedValue({
      id: 'mem-01',
      unitId: 'unit-01',
      userId: 'mgr-01',
      role: 'unit_manager',
    });

    const unit = await service.createOrganisationUnit(
      'org-01',
      'branch',
      'Lagos Branch',
      'BRANCH-LOS-01',
      'NG',
      'Lagos',
      '12 Marina Road',
      'mgr-01',
    );

    expect(unit.code).toBe('BRANCH-LOS-01');
    expect(prisma.organisationUnitMembership.upsert).toHaveBeenCalled();
  });

  it('should verify cross-tenant access for enterprise group owner', async () => {
    prisma.organisationMember.findFirst.mockResolvedValue(null);
    prisma.organisationHierarchy.findUnique.mockResolvedValue({
      id: 'hier-01',
      childOrgId: 'org-child-01',
      enterpriseGroup: {
        ownerUserId: 'owner-user-01',
      },
    });

    const hasAccess = await service.verifyCrossTenantAccess('owner-user-01', 'org-child-01');
    expect(hasAccess).toBe(true);
  });

  it('should reject cross-tenant access for unrelated user', async () => {
    prisma.organisationMember.findFirst.mockResolvedValue(null);
    prisma.organisationHierarchy.findUnique.mockResolvedValue(null);
    prisma.user.findUnique.mockResolvedValue({ id: 'intruder-01', isSuperAdmin: false });

    const hasAccess = await service.verifyCrossTenantAccess('intruder-01', 'org-child-01');
    expect(hasAccess).toBe(false);
  });
});

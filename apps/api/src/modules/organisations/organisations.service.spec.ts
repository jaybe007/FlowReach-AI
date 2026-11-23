import { Test, TestingModule } from '@nestjs/testing';
import { OrganisationsService } from './organisations.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { RoleCode } from '@flowreach/shared';

describe('OrganisationsService', () => {
  let service: OrganisationsService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      organisation: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      organisationMember: {
        create: jest.fn(),
        findMany: jest.fn(),
      },
      role: {
        findFirst: jest.fn(),
        create: jest.fn(),
      },
      userRole: {
        create: jest.fn(),
        findMany: jest.fn(),
      },
      $transaction: jest.fn((callback) => callback(prisma)),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrganisationsService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: { log: jest.fn() } },
      ],
    }).compile();

    service = module.get<OrganisationsService>(OrganisationsService);
  });

  it('should create an organisation and assign ORG_OWNER role to creator', async () => {
    prisma.organisation.findUnique.mockResolvedValue(null);
    prisma.organisation.create.mockResolvedValue({
      id: 'org-1',
      name: 'Apex Solar Ltd',
      slug: 'apex-solar-ltd',
      countryCode: 'NG',
      currency: 'USD',
      status: 'active',
    });
    prisma.role.findFirst.mockResolvedValue({
      id: 'role-owner',
      code: RoleCode.ORG_OWNER,
    });
    prisma.organisationMember.create.mockResolvedValue({});
    prisma.userRole.create.mockResolvedValue({});

    const org = await service.create('user-1', {
      name: 'Apex Solar Ltd',
      countryCode: 'NG',
      currency: 'USD',
    });

    expect(org.name).toBe('Apex Solar Ltd');
    expect(org.slug).toBe('apex-solar-ltd');
    expect(prisma.organisationMember.create).toHaveBeenCalled();
    expect(prisma.userRole.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'user-1',
          roleId: 'role-owner',
        }),
      }),
    );
  });

  it('should suspend and reactivate organisation account', async () => {
    prisma.organisation.update.mockResolvedValueOnce({
      id: 'org-1',
      status: 'suspended',
    });
    const suspended = await service.suspend('org-1', 'admin-1');
    expect(suspended.status).toBe('suspended');

    prisma.organisation.update.mockResolvedValueOnce({
      id: 'org-1',
      status: 'active',
    });
    const reactivated = await service.reactivate('org-1', 'admin-1');
    expect(reactivated.status).toBe('active');
  });
});

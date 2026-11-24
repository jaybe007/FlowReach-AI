import { Test, TestingModule } from '@nestjs/testing';
import { WhiteLabelManagementService } from './white-label-management.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';

describe('WhiteLabelManagementService', () => {
  let service: WhiteLabelManagementService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      whiteLabelAccount: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      whiteLabelBranding: {
        create: jest.fn(),
        upsert: jest.fn(),
      },
      customDomain: {
        findUnique: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WhiteLabelManagementService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<WhiteLabelManagementService>(WhiteLabelManagementService);
  });

  it('should provision a white-label account and seed default branding', async () => {
    prisma.whiteLabelAccount.findUnique.mockResolvedValue(null);
    prisma.whiteLabelAccount.create.mockResolvedValue({
      id: 'wl-01',
      organisationId: 'org-agency-01',
      primaryDomain: 'agency.com',
      maxSubTenants: 100,
    });
    prisma.whiteLabelBranding.create.mockResolvedValue({
      id: 'brand-01',
      whiteLabelAccountId: 'wl-01',
      brandName: 'Partner Platform',
    });

    const account = await service.createWhiteLabelAccount('org-agency-01', 'agency.com', 100);
    expect(account.id).toBe('wl-01');
    expect(prisma.whiteLabelAccount.create).toHaveBeenCalled();
    expect(prisma.whiteLabelBranding.create).toHaveBeenCalled();
  });

  it('should reject creating white-label account if organisation already has one', async () => {
    prisma.whiteLabelAccount.findUnique.mockResolvedValue({ id: 'existing-wl' });

    await expect(
      service.createWhiteLabelAccount('org-agency-01'),
    ).rejects.toThrow(BadRequestException);
  });

  it('should configure branding tokens and custom CSS', async () => {
    prisma.whiteLabelAccount.findUnique.mockResolvedValue({ id: 'wl-01' });
    prisma.whiteLabelBranding.upsert.mockResolvedValue({
      id: 'brand-01',
      whiteLabelAccountId: 'wl-01',
      brandName: 'SalesPulse AI',
      primaryColor: '#6366F1',
      accentColor: '#10B981',
      supportEmail: 'support@salespulse.io',
    });

    const branding = await service.configureBranding('wl-01', {
      brandName: 'SalesPulse AI',
      primaryColor: '#6366F1',
      accentColor: '#10B981',
      supportEmail: 'support@salespulse.io',
    });

    expect(branding.brandName).toBe('SalesPulse AI');
    expect(branding.primaryColor).toBe('#6366F1');
  });

  it('should resolve default FlowReach AI branding when no white-label account configured', async () => {
    prisma.whiteLabelAccount.findUnique.mockResolvedValue(null);

    const branding = await service.getBrandingByOrganisation('org-standard-01');
    expect(branding.brandName).toBe('FlowReach AI');
    expect(branding.primaryColor).toBe('#2563EB');
  });

  it('should resolve white-label branding from custom domain lookup', async () => {
    prisma.customDomain.findUnique.mockResolvedValue({
      domainName: 'app.salespulse.io',
      organisationId: 'org-agency-01',
    });
    prisma.whiteLabelAccount.findUnique.mockResolvedValue({
      organisationId: 'org-agency-01',
      branding: {
        brandName: 'SalesPulse AI',
        primaryColor: '#6366F1',
      },
    });

    const branding = await service.getBrandingByDomain('app.salespulse.io');
    expect(branding.brandName).toBe('SalesPulse AI');
  });
});

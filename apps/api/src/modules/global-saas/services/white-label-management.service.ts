import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class WhiteLabelManagementService {
  private readonly logger = new Logger(WhiteLabelManagementService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Provision a white-label account for an authorised agency/partner
   */
  async createWhiteLabelAccount(
    organisationId: string,
    primaryDomain?: string,
    maxSubTenants: number = 50,
    contractAgreementRef?: string,
  ) {
    const existing = await this.prisma.whiteLabelAccount.findUnique({
      where: { organisationId },
    });
    if (existing) {
      throw new BadRequestException(`Organisation '${organisationId}' already has a White-Label account`);
    }

    const account = await this.prisma.whiteLabelAccount.create({
      data: {
        organisationId,
        primaryDomain,
        maxSubTenants,
        contractAgreementRef,
        status: 'active',
        isCustomDomainEnabled: true,
        isEmailBrandingEnabled: true,
      },
    });

    // Seed default branding record
    await this.prisma.whiteLabelBranding.create({
      data: {
        whiteLabelAccountId: account.id,
        brandName: 'Partner Platform',
        primaryColor: '#4F46E5',
        accentColor: '#06B6D4',
      },
    });

    this.logger.log(`Created White-Label Account '${account.id}' for Org '${organisationId}'`);
    return account;
  }

  /**
   * Configure or update visual identity and branding tokens
   */
  async configureBranding(
    whiteLabelAccountId: string,
    brandingData: {
      brandName?: string;
      tagline?: string;
      logoUrl?: string;
      logoDarkUrl?: string;
      faviconUrl?: string;
      primaryColor?: string;
      accentColor?: string;
      emailSenderName?: string;
      emailSenderAddress?: string;
      supportEmail?: string;
      helpCentreUrl?: string;
      customCss?: string;
    },
  ) {
    const account = await this.prisma.whiteLabelAccount.findUnique({
      where: { id: whiteLabelAccountId },
    });
    if (!account) {
      throw new NotFoundException(`White-Label Account '${whiteLabelAccountId}' not found`);
    }

    const branding = await this.prisma.whiteLabelBranding.upsert({
      where: { whiteLabelAccountId },
      create: {
        whiteLabelAccountId,
        brandName: brandingData.brandName || 'Partner Platform',
        tagline: brandingData.tagline,
        logoUrl: brandingData.logoUrl,
        logoDarkUrl: brandingData.logoDarkUrl,
        faviconUrl: brandingData.faviconUrl,
        primaryColor: brandingData.primaryColor || '#4F46E5',
        accentColor: brandingData.accentColor || '#06B6D4',
        emailSenderName: brandingData.emailSenderName,
        emailSenderAddress: brandingData.emailSenderAddress,
        supportEmail: brandingData.supportEmail,
        helpCentreUrl: brandingData.helpCentreUrl,
        customCss: brandingData.customCss,
      },
      update: {
        ...brandingData,
      },
    });

    this.logger.log(`Updated Branding for White-Label Account '${whiteLabelAccountId}' [${branding.brandName}]`);
    return branding;
  }

  /**
   * Resolve branding configuration by tenant organisation ID
   */
  async getBrandingByOrganisation(organisationId: string) {
    const account = await this.prisma.whiteLabelAccount.findUnique({
      where: { organisationId },
      include: {
        branding: true,
      },
    });

    if (account && account.branding) {
      return account.branding;
    }

    // Default FlowReach AI Branding
    return {
      brandName: 'FlowReach AI',
      tagline: 'Discover. Connect. Automate. Grow.',
      logoUrl: '/brand/flowreach-logo.svg',
      logoDarkUrl: '/brand/flowreach-logo-dark.svg',
      faviconUrl: '/favicon.ico',
      primaryColor: '#2563EB',
      accentColor: '#10B981',
      emailSenderName: 'FlowReach AI Team',
      emailSenderAddress: 'notifications@flowreach.ai',
      supportEmail: 'support@flowreach.ai',
      helpCentreUrl: 'https://docs.flowreach.ai',
      customCss: null,
    };
  }

  /**
   * Resolve branding by incoming request hostname/domain
   */
  async getBrandingByDomain(domainName: string) {
    const customDomain = await this.prisma.customDomain.findUnique({
      where: { domainName: domainName.toLowerCase() },
    });

    if (customDomain) {
      return this.getBrandingByOrganisation(customDomain.organisationId);
    }

    return this.getBrandingByOrganisation('default');
  }

  /**
   * Update White-Label account status (active, suspended, pending_approval)
   */
  async updateWhiteLabelStatus(whiteLabelAccountId: string, status: string) {
    return this.prisma.whiteLabelAccount.update({
      where: { id: whiteLabelAccountId },
      data: { status },
    });
  }
}

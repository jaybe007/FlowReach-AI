import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  OnModuleInit,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { ConnectorRegistryService } from './connector-registry.service';
import {
  InstallIntegrationDto,
  ConfigureIntegrationConnectionDto,
} from '../dto/integrations.dto';
import {
  DEFAULT_INTEGRATION_PROVIDERS,
  DEFAULT_INTEGRATION_APPS,
  IntegrationInstallationStatus,
  IntegrationConnectionHealth,
} from '@flowreach/shared';

@Injectable()
export class IntegrationMarketplaceService implements OnModuleInit {
  private readonly logger = new Logger(IntegrationMarketplaceService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly connectorRegistry: ConnectorRegistryService,
    @Optional() private readonly auditService?: AuditService,
  ) {}

  async onModuleInit() {
    await this.seedDefaultsIfEmpty();
  }

  /**
   * Automatically provisions baseline integration providers and apps on startup.
   */
  async seedDefaultsIfEmpty() {
    try {
      const providerCount = await this.prisma.integrationProvider.count();
      if (providerCount === 0) {
        this.logger.log('Seeding default integration providers and apps...');

        for (const prov of DEFAULT_INTEGRATION_PROVIDERS) {
          const createdProv = await this.prisma.integrationProvider.upsert({
            where: { providerKey: prov.providerKey },
            update: {},
            create: {
              providerKey: prov.providerKey,
              name: prov.name,
              category: prov.category,
              authType: prov.authType,
              isOfficial: prov.isOfficial,
              websiteUrl: prov.websiteUrl,
              documentationUrl: prov.documentationUrl,
              oauthConfig: prov.oauthConfig as any,
            },
          });

          // Find associated apps
          const apps = DEFAULT_INTEGRATION_APPS.filter((a) => a.providerKey === prov.providerKey);
          for (const app of apps) {
            await this.prisma.integrationApp.upsert({
              where: { appKey: app.appKey },
              update: {},
              create: {
                providerId: createdProv.id,
                appKey: app.appKey,
                title: app.title,
                shortDescription: app.shortDescription,
                fullDescription: app.fullDescription,
                category: app.category,
                version: app.version,
                isPopular: app.isPopular,
                features: app.features as any,
                supportedScopes: app.supportedScopes as any,
                requiredPermissions: app.requiredPermissions as any,
              },
            });
          }
        }
        this.logger.log('Default integration catalog successfully seeded.');
      }
    } catch (err: any) {
      this.logger.warn(`Could not seed integration catalog (schema may not be migrated yet): ${err.message}`);
    }
  }

  /**
   * Lists the integration directory with tenant-specific installation states.
   */
  async listDirectory(organisationId: string, category?: string, search?: string) {
    const where: any = { status: 'published' };
    if (category) where.category = category;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { shortDescription: { contains: search, mode: 'insensitive' } },
      ];
    }

    const apps = await this.prisma.integrationApp.findMany({
      where,
      include: {
        provider: true,
        installations: {
          where: { organisationId },
          include: { connection: true },
        },
      },
      orderBy: [{ isPopular: 'desc' }, { title: 'asc' }],
    });

    return apps.map((app: any) => {
      const installation = app.installations[0] || null;
      return {
        id: app.id,
        appKey: app.appKey,
        title: app.title,
        shortDescription: app.shortDescription,
        category: app.category,
        version: app.version,
        isPopular: app.isPopular,
        features: app.features,
        supportedScopes: app.supportedScopes,
        provider: {
          key: app.provider.providerKey,
          name: app.provider.name,
          authType: app.provider.authType,
          websiteUrl: app.provider.websiteUrl,
        },
        installation: installation
          ? {
              id: installation.id,
              status: installation.status,
              installedAt: installation.installedAt,
              lastSyncAt: installation.lastSyncAt,
              connectionHealth: installation.connection?.healthStatus || 'not_connected',
            }
          : null,
      };
    });
  }

  /**
   * Retrieves full details and setup guide for a single app.
   */
  async getAppDetails(appKey: string, organisationId: string) {
    const app = await this.prisma.integrationApp.findUnique({
      where: { appKey },
      include: {
        provider: true,
        installations: {
          where: { organisationId },
          include: { connection: true, fieldMappings: true },
        },
      },
    });

    if (!app) {
      throw new NotFoundException(`Integration app "${appKey}" not found.`);
    }

    return app;
  }

  /**
   * Installs an integration application into an organisation.
   */
  async installApp(organisationId: string, userId: string, dto: InstallIntegrationDto) {
    const app = await this.prisma.integrationApp.findUnique({
      where: { id: dto.appId },
    });

    if (!app) {
      throw new NotFoundException('Integration app not found.');
    }

    const installation = await this.prisma.integrationInstallation.upsert({
      where: {
        organisationId_appId: { organisationId, appId: app.id },
      },
      update: {
        status: IntegrationInstallationStatus.ACTIVE,
        settings: dto.settings || {},
        grantedScopes: (dto.grantedScopes || app.supportedScopes) as any,
        uninstalledAt: null,
      },
      create: {
        organisationId,
        appId: app.id,
        installedByUserId: userId,
        status: IntegrationInstallationStatus.ACTIVE,
        settings: dto.settings || {},
        grantedScopes: (dto.grantedScopes || app.supportedScopes) as any,
      },
    });

    this.logger.log(`Installed app "${app.title}" for organisation ${organisationId}`);

    await this.auditService?.log({
      organisationId,
      userId,
      action: 'integration.installed',
      resource: 'integration_installation',
      resourceId: installation.id,
      details: { appId: app.id, appKey: app.appKey, title: app.title },
    });

    return installation;
  }

  /**
   * Configures or updates encrypted connection credentials.
   */
  async configureConnection(
    organisationId: string,
    installationId: string,
    dto: ConfigureIntegrationConnectionDto,
    userId?: string,
  ) {
    const installation = await this.prisma.integrationInstallation.findFirst({
      where: { id: installationId, organisationId },
      include: { app: { include: { provider: true } } },
    });

    if (!installation) {
      throw new NotFoundException('Installation record not found.');
    }

    // Encrypt credentials before storage
    const encryptedCredentials = this.connectorRegistry.encryptCredentials(dto.credentials);

    // Test credentials against registered connector if available
    let healthStatus: string = IntegrationConnectionHealth.HEALTHY;
    let lastError: string | null = null;
    let accountId = dto.externalAccountId;
    let accountName = dto.externalAccountName;

    if (this.connectorRegistry.hasConnector(installation.app.provider.providerKey)) {
      const connector = this.connectorRegistry.getConnector(installation.app.provider.providerKey);
      const test = await connector.testConnection(dto.credentials);
      if (!test.success) {
        healthStatus = IntegrationConnectionHealth.DEGRADED;
        lastError = test.message;
      } else {
        accountId = test.externalAccountId || accountId;
        accountName = test.externalAccountName || accountName;
      }
    }

    const connection = await this.prisma.integrationConnection.upsert({
      where: { installationId },
      update: {
        authType: dto.authType,
        encryptedCredentials,
        externalAccountId: accountId,
        externalAccountName: accountName,
        healthStatus,
        lastError,
        lastHealthCheckAt: new Date(),
      },
      create: {
        installationId,
        authType: dto.authType,
        encryptedCredentials,
        externalAccountId: accountId,
        externalAccountName: accountName,
        healthStatus,
        lastError,
        lastHealthCheckAt: new Date(),
      },
    });

    await this.auditService?.log({
      organisationId,
      userId: userId ?? null,
      action: 'integration.configured',
      resource: 'integration_connection',
      resourceId: connection.id,
      details: {
        installationId,
        providerKey: installation.app.provider.providerKey,
        authType: dto.authType,
        healthStatus: connection.healthStatus,
      },
    });

    return {
      connectionId: connection.id,
      healthStatus: connection.healthStatus,
      externalAccountName: connection.externalAccountName,
      lastHealthCheckAt: connection.lastHealthCheckAt,
      lastError: connection.lastError,
    };
  }

  /**
   * Tests connection health for an installed application.
   */
  async testConnection(organisationId: string, installationId: string) {
    const installation = await this.prisma.integrationInstallation.findFirst({
      where: { id: installationId, organisationId },
      include: {
        connection: true,
        app: { include: { provider: true } },
      },
    });

    if (!installation || !installation.connection) {
      throw new NotFoundException('Installation or connection not found.');
    }

    const credentials = this.connectorRegistry.decryptCredentials(
      installation.connection.encryptedCredentials,
    );

    const connector = this.connectorRegistry.getConnector(installation.app.provider.providerKey);
    const result = await connector.testConnection(credentials);

    const updated = await this.prisma.integrationConnection.update({
      where: { id: installation.connection.id },
      data: {
        healthStatus: result.success
          ? IntegrationConnectionHealth.HEALTHY
          : IntegrationConnectionHealth.DEGRADED,
        lastError: result.success ? null : result.message,
        lastHealthCheckAt: new Date(),
      },
    });

    return {
      success: result.success,
      message: result.message,
      healthStatus: updated.healthStatus,
      lastHealthCheckAt: updated.lastHealthCheckAt,
    };
  }

  /**
   * Disconnects / uninstalls an application.
   */
  async disconnectApp(organisationId: string, installationId: string, userId?: string) {
    const installation = await this.prisma.integrationInstallation.findFirst({
      where: { id: installationId, organisationId },
    });

    if (!installation) {
      throw new NotFoundException('Installation not found.');
    }

    await this.prisma.integrationInstallation.update({
      where: { id: installationId },
      data: {
        status: IntegrationInstallationStatus.UNINSTALLED,
        uninstalledAt: new Date(),
      },
    });

    // Clean up connection credentials
    await this.prisma.integrationConnection.deleteMany({
      where: { installationId },
    });

    await this.auditService?.log({
      organisationId,
      userId: userId ?? null,
      action: 'integration.disconnected',
      resource: 'integration_installation',
      resourceId: installationId,
      details: { appId: installation.appId },
    });

    return { success: true, message: 'Integration disconnected and credentials cleared.' };
  }
}

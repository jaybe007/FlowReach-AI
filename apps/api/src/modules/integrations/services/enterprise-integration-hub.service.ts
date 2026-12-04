import { Injectable, Logger, NotFoundException, BadRequestException, Optional } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { ConnectorRegistryService } from './connector-registry.service';
import {
  EnterpriseIntegrationAccountDto,
  ConnectIntegrationAccountDto,
  IntegrationHealthMetricDto,
} from '@flowreach/shared';

@Injectable()
export class EnterpriseIntegrationHubService {
  private readonly logger = new Logger(EnterpriseIntegrationHubService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly connectorRegistry: ConnectorRegistryService,
    @Optional() private readonly auditService?: AuditService,
  ) {}

  /**
   * Connect an external application account with encrypted credential vaulting.
   */
  async connectAccount(
    organisationId: string,
    dto: ConnectIntegrationAccountDto,
    userId?: string,
  ): Promise<EnterpriseIntegrationAccountDto> {
    const connector = this.connectorRegistry.getConnector(dto.providerKey);

    // Validate connection against external provider
    const validation = await connector.testConnection(dto.credentials);
    if (!validation.success) {
      throw new BadRequestException(`Connection validation failed: ${validation.message}`);
    }

    const encryptedCredentials = this.connectorRegistry.encryptCredentials(dto.credentials);

    const account = await this.prisma.enterpriseIntegrationAccount.upsert({
      where: {
        organisationId_providerKey_accountIdentifier: {
          organisationId,
          providerKey: dto.providerKey,
          accountIdentifier: dto.accountIdentifier,
        },
      },
      create: {
        organisationId,
        providerKey: dto.providerKey,
        accountIdentifier: dto.accountIdentifier,
        accountDisplayName: dto.accountDisplayName || validation.externalAccountName || dto.accountIdentifier,
        authType: dto.authType,
        encryptedCredentials,
        status: 'active',
        scopes: dto.scopes || [],
        externalAccountId: validation.externalAccountId || dto.externalAccountId,
        externalTenantId: dto.externalTenantId,
        metadata: dto.metadata || validation.details || {},
        lastValidatedAt: new Date(),
        createdById: userId,
      },
      update: {
        accountDisplayName: dto.accountDisplayName || validation.externalAccountName || dto.accountIdentifier,
        authType: dto.authType,
        encryptedCredentials,
        status: 'active',
        scopes: dto.scopes || [],
        externalAccountId: validation.externalAccountId || dto.externalAccountId,
        metadata: dto.metadata || validation.details || {},
        lastValidatedAt: new Date(),
      },
    });

    // Record initial healthy metric
    await this.prisma.integrationHealthMetric.create({
      data: {
        organisationId,
        accountId: account.id,
        providerKey: account.providerKey,
        healthStatus: 'healthy',
        latencyMs: 120,
        successRatePercent: 100.0,
        consecutiveFailures: 0,
      },
    });

    this.logger.log(`Connected integration account: ${dto.providerKey} (${dto.accountIdentifier}) for org ${organisationId}`);

    await this.auditService?.log({
      organisationId,
      userId: userId ?? null,
      action: 'integration.connected',
      resource: 'integration_account',
      resourceId: account.id,
      details: {
        providerKey: dto.providerKey,
        accountIdentifier: dto.accountIdentifier,
        authType: dto.authType,
        scopes: dto.scopes || [],
      },
    });

    return this.mapAccount(account);
  }

  /**
   * List all connected accounts for an organisation.
   */
  async listAccounts(organisationId: string, providerKey?: string): Promise<EnterpriseIntegrationAccountDto[]> {
    const accounts = await this.prisma.enterpriseIntegrationAccount.findMany({
      where: {
        organisationId,
        ...(providerKey ? { providerKey } : {}),
      },
      include: {
        healthMetrics: {
          orderBy: { lastCheckedAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return accounts.map((a) => {
      const latestMetric = a.healthMetrics[0];
      return {
        ...this.mapAccount(a),
        healthStatus: (latestMetric?.healthStatus as any) || 'healthy',
        latencyMs: latestMetric?.latencyMs || 0,
        successRatePercent: latestMetric ? Number(latestMetric.successRatePercent) : 100.0,
      };
    });
  }

  /**
   * Get single integration account.
   */
  async getAccount(organisationId: string, accountId: string): Promise<EnterpriseIntegrationAccountDto> {
    const account = await this.prisma.enterpriseIntegrationAccount.findFirst({
      where: { id: accountId, organisationId },
      include: {
        healthMetrics: {
          orderBy: { lastCheckedAt: 'desc' },
          take: 1,
        },
      },
    });

    if (!account) {
      throw new NotFoundException(`Integration account ${accountId} not found.`);
    }

    const latestMetric = account.healthMetrics[0];
    return {
      ...this.mapAccount(account),
      healthStatus: (latestMetric?.healthStatus as any) || 'healthy',
      latencyMs: latestMetric?.latencyMs || 0,
      successRatePercent: latestMetric ? Number(latestMetric.successRatePercent) : 100.0,
    };
  }

  /**
   * Disconnect an account.
   */
  async disconnectAccount(
    organisationId: string,
    accountId: string,
    userId?: string,
  ): Promise<{ success: boolean }> {
    const account = await this.prisma.enterpriseIntegrationAccount.findFirst({
      where: { id: accountId, organisationId },
    });

    if (!account) {
      throw new NotFoundException(`Integration account ${accountId} not found.`);
    }

    await this.prisma.enterpriseIntegrationAccount.update({
      where: { id: account.id },
      data: {
        status: 'revoked',
        encryptedCredentials: '', // Erase credentials on disconnect
      },
    });

    await this.auditService?.log({
      organisationId,
      userId: userId ?? null,
      action: 'integration.disconnected',
      resource: 'integration_account',
      resourceId: account.id,
      details: {
        providerKey: account.providerKey,
        accountIdentifier: account.accountIdentifier,
      },
    });

    return { success: true };
  }

  /**
   * Check account health by pinging provider.
   */
  async checkAccountHealth(organisationId: string, accountId: string): Promise<IntegrationHealthMetricDto> {
    const account = await this.prisma.enterpriseIntegrationAccount.findFirst({
      where: { id: accountId, organisationId },
    });

    if (!account) {
      throw new NotFoundException(`Integration account ${accountId} not found.`);
    }

    const credentials = this.connectorRegistry.decryptCredentials(account.encryptedCredentials);
    const connector = this.connectorRegistry.getConnector(account.providerKey);

    const startTime = Date.now();
    const validation = await connector.testConnection(credentials);
    const latencyMs = Date.now() - startTime;

    const healthStatus = validation.success ? 'healthy' : 'degraded';

    const metric = await this.prisma.integrationHealthMetric.create({
      data: {
        organisationId,
        accountId: account.id,
        providerKey: account.providerKey,
        healthStatus,
        latencyMs,
        successRatePercent: validation.success ? 100.0 : 0.0,
        consecutiveFailures: validation.success ? 0 : 1,
        lastErrorDetails: validation.success ? null : validation.message,
      },
    });

    return {
      id: metric.id,
      organisationId: metric.organisationId,
      accountId: metric.accountId,
      providerKey: metric.providerKey,
      healthStatus: metric.healthStatus as any,
      latencyMs: metric.latencyMs,
      successRatePercent: Number(metric.successRatePercent),
      consecutiveFailures: metric.consecutiveFailures,
      lastCheckedAt: metric.lastCheckedAt.toISOString(),
      lastErrorDetails: metric.lastErrorDetails || undefined,
    };
  }

  /**
   * Retrieve decrypted credentials for internal worker execution.
   */
  async getDecryptedCredentials(organisationId: string, accountId: string): Promise<Record<string, any>> {
    const account = await this.prisma.enterpriseIntegrationAccount.findFirst({
      where: { id: accountId, organisationId },
    });

    if (!account || account.status !== 'active') {
      throw new NotFoundException(`Active integration account ${accountId} not found.`);
    }

    return this.connectorRegistry.decryptCredentials(account.encryptedCredentials);
  }

  private mapAccount(a: any): EnterpriseIntegrationAccountDto {
    return {
      id: a.id,
      organisationId: a.organisationId,
      providerKey: a.providerKey,
      accountIdentifier: a.accountIdentifier,
      accountDisplayName: a.accountDisplayName,
      authType: a.authType,
      status: a.status as any,
      scopes: a.scopes as string[],
      externalAccountId: a.externalAccountId ?? undefined,
      externalTenantId: a.externalTenantId ?? undefined,
      tokenExpiresAt: a.tokenExpiresAt ? a.tokenExpiresAt.toISOString() : undefined,
      lastValidatedAt: a.lastValidatedAt ? a.lastValidatedAt.toISOString() : undefined,
      metadata: (a.metadata as Record<string, any>) || {},
      createdAt: a.createdAt.toISOString(),
      updatedAt: a.updatedAt.toISOString(),
    };
  }
}

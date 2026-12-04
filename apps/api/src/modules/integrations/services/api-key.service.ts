import {
  Injectable,
  UnauthorizedException,
  NotFoundException,
  Logger,
  BadRequestException,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import * as crypto from 'crypto';
import { CreateApiKeyDto } from '../dto/integrations.dto';
import { ApiKeyStatus } from '@flowreach/shared';

@Injectable()
export class ApiKeyService {
  private readonly logger = new Logger(ApiKeyService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly auditService?: AuditService,
  ) {}

  /**
   * Hashes a raw API token string using SHA-256.
   */
  public hashKey(rawKey: string): string {
    return crypto.createHash('sha256').update(rawKey).digest('hex');
  }

  /**
   * Creates a new scoped developer API key.
   * Returns the newly generated plaintext key ONCE.
   */
  async createApiKey(organisationId: string, userId: string, dto: CreateApiKeyDto) {
    // Generate 32 bytes of cryptographic randomness
    const randomSecret = crypto.randomBytes(24).toString('hex');
    const rawKey = `fr_live_${randomSecret}`;
    const keyPrefix = rawKey.substring(0, 14); // e.g. 'fr_live_1a2b3c'
    const keyHash = this.hashKey(rawKey);

    const expiresAt = dto.expiresAt ? new Date(dto.expiresAt) : null;

    const apiKey = await this.prisma.integrationApiKey.create({
      data: {
        organisationId,
        createdById: userId,
        name: dto.name,
        keyPrefix,
        keyHash,
        scopes: dto.scopes,
        rateLimitPerMinute: dto.rateLimitPerMinute || 120,
        expiresAt,
        status: ApiKeyStatus.ACTIVE,
      },
    });

    this.logger.log(`Created new API key ${keyPrefix} for organisation ${organisationId}`);

    await this.auditService?.log({
      organisationId,
      userId,
      action: 'api_key.created',
      resource: 'api_key',
      resourceId: apiKey.id,
      details: {
        name: apiKey.name,
        keyPrefix: apiKey.keyPrefix,
        scopes: apiKey.scopes,
        expiresAt: apiKey.expiresAt,
      },
    });

    return {
      apiKey: {
        id: apiKey.id,
        name: apiKey.name,
        keyPrefix: apiKey.keyPrefix,
        scopes: apiKey.scopes,
        rateLimitPerMinute: apiKey.rateLimitPerMinute,
        expiresAt: apiKey.expiresAt,
        createdAt: apiKey.createdAt,
      },
      rawKey, // Returned only upon initial generation!
    };
  }

  /**
   * Validates an incoming raw API key string.
   * Verifies hash, status, expiration, and records usage telemetry.
   */
  async validateApiKey(rawKey: string, ipAddress?: string) {
    if (!rawKey.startsWith('fr_live_')) {
      throw new UnauthorizedException('Invalid API key format.');
    }

    const keyHash = this.hashKey(rawKey);

    const apiKey = await this.prisma.integrationApiKey.findUnique({
      where: { keyHash },
    });

    if (!apiKey) {
      throw new UnauthorizedException('API key is invalid or does not exist.');
    }

    if (apiKey.status !== ApiKeyStatus.ACTIVE) {
      await this.auditService?.log({
        organisationId: apiKey.organisationId,
        action: 'api_key.auth_failed',
        resource: 'api_key',
        resourceId: apiKey.id,
        details: { keyPrefix: apiKey.keyPrefix, status: apiKey.status, reason: 'inactive_key' },
        ipAddress,
      });
      await this.auditService?.log({
        organisationId: apiKey.organisationId,
        action: 'security.suspicious_activity',
        resource: 'api_key',
        resourceId: apiKey.id,
        details: {
          signal: 'revoked_or_inactive_api_key_attempt',
          keyPrefix: apiKey.keyPrefix,
          status: apiKey.status,
        },
        ipAddress,
      });
      throw new UnauthorizedException(`API key is ${apiKey.status}.`);
    }

    if (apiKey.expiresAt && new Date() > apiKey.expiresAt) {
      await this.prisma.integrationApiKey.update({
        where: { id: apiKey.id },
        data: { status: ApiKeyStatus.EXPIRED },
      });
      await this.auditService?.log({
        organisationId: apiKey.organisationId,
        action: 'api_key.auth_failed',
        resource: 'api_key',
        resourceId: apiKey.id,
        details: { keyPrefix: apiKey.keyPrefix, reason: 'expired_key' },
        ipAddress,
      });
      throw new UnauthorizedException('API key has expired.');
    }

    // Update last used timestamp and IP asynchronously
    this.prisma.integrationApiKey
      .update({
        where: { id: apiKey.id },
        data: {
          lastUsedAt: new Date(),
          lastUsedIp: ipAddress || null,
        },
      })
      .catch((err: any) => this.logger.error(`Failed to update API key last used: ${err.message}`));

    return {
      id: apiKey.id,
      organisationId: apiKey.organisationId,
      name: apiKey.name,
      scopes: apiKey.scopes as string[],
      rateLimitPerMinute: apiKey.rateLimitPerMinute,
    };
  }

  /**
   * Lists all active or revoked API keys for an organisation.
   */
  async listApiKeys(organisationId: string) {
    const keys = await this.prisma.integrationApiKey.findMany({
      where: { organisationId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        keyPrefix: true,
        scopes: true,
        rateLimitPerMinute: true,
        expiresAt: true,
        lastUsedAt: true,
        lastUsedIp: true,
        status: true,
        createdAt: true,
      },
    });

    return keys;
  }

  /**
   * Revokes an existing API key immediately.
   */
  async revokeApiKey(organisationId: string, apiKeyId: string, actorUserId?: string) {
    const key = await this.prisma.integrationApiKey.findFirst({
      where: { id: apiKeyId, organisationId },
    });

    if (!key) {
      throw new NotFoundException('API key not found.');
    }

    const updated = await this.prisma.integrationApiKey.update({
      where: { id: apiKeyId },
      data: { status: ApiKeyStatus.REVOKED },
    });

    this.logger.warn(`API key ${key.keyPrefix} revoked for organisation ${organisationId}`);

    await this.auditService?.log({
      organisationId,
      userId: actorUserId ?? null,
      action: 'api_key.revoked',
      resource: 'api_key',
      resourceId: key.id,
      details: {
        name: key.name,
        keyPrefix: key.keyPrefix,
      },
    });

    return {
      success: true,
      message: 'API key revoked successfully.',
      keyId: updated.id,
      status: updated.status,
    };
  }
}

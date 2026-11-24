import {
  Injectable,
  UnauthorizedException,
  NotFoundException,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import * as crypto from 'crypto';
import { CreateApiKeyDto } from '../dto/integrations.dto';
import { ApiKeyStatus } from '@flowreach/shared';

@Injectable()
export class ApiKeyService {
  private readonly logger = new Logger(ApiKeyService.name);

  constructor(private readonly prisma: PrismaService) {}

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
      throw new UnauthorizedException(`API key is ${apiKey.status}.`);
    }

    if (apiKey.expiresAt && new Date() > apiKey.expiresAt) {
      await this.prisma.integrationApiKey.update({
        where: { id: apiKey.id },
        data: { status: ApiKeyStatus.EXPIRED },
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
  async revokeApiKey(organisationId: string, apiKeyId: string) {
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

    return {
      success: true,
      message: 'API key revoked successfully.',
      keyId: updated.id,
      status: updated.status,
    };
  }
}

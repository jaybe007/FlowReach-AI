// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7 (HARDENED IN 7.10 & 7.11A): TAX PROVIDER ADAPTER SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  Injectable,
  Logger,
  OnModuleInit,
  NotFoundException,
  BadRequestException,
  ServiceUnavailableException,
  InternalServerErrorException,
  Optional,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../../../prisma/prisma.service';
import { TaxAuditService } from './tax-audit.service';

export type TaxFallbackPolicy =
  | 'APPROVED_MANUAL_CONFIGURATION'
  | 'PROVIDER_REQUIRED'
  | 'CALCULATION_UNAVAILABLE';

export interface TaxProviderStatus {
  provider: string;
  displayName: string;
  isEnabled: boolean;
  isLiveMode: boolean;
  healthStatus: 'HEALTHY' | 'MANUAL_FALLBACK' | 'UNCONFIGURED' | 'DISABLED';
  requiresExternalCredentials: boolean;
  fallbackPolicy: TaxFallbackPolicy;
  settings: Record<string, any>;
}

export interface ConfigureExternalProviderDto {
  provider: 'MANUAL_ENGINE' | 'STRIPE_TAX' | 'AVALARA' | 'TAXJAR' | 'VERTEX';
  displayName: string;
  isEnabled: boolean;
  isLiveMode?: boolean;
  credentials?: Record<string, string>;
  settings?: Record<string, any>;
}

export interface ProviderExecutionOptions {
  timeoutMs?: number;
  maxRetries?: number;
  fallbackPolicy?: TaxFallbackPolicy;
  manualFallbackApproved?: boolean;
  organisationId?: string;
  jurisdictionCode?: string;
  actorId?: string;
}

const REQUIRED_KEY_BYTE_LENGTH = 32;
const GCM_IV_BYTE_LENGTH = 12;
const GCM_AUTH_TAG_BYTE_LENGTH = 16;

@Injectable()
export class TaxProviderService implements OnModuleInit {
  private readonly logger = new Logger(TaxProviderService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly auditService?: TaxAuditService,
  ) {}

  async onModuleInit() {
    await this.seedDefaultProviders();
  }

  /**
   * Strictly resolves and validates TAX_PROVIDER_ENCRYPTION_KEY as an exact 32-byte key.
   * Accepted formats:
   *  - 64-character hexadecimal string (32 raw bytes)
   *  - Canonical base64 string decoding to exactly 32 raw bytes (44 chars)
   *
   * Security guarantees (Stage 7.11A / SEC-01):
   *  - NEVER falls back to JWT_SECRET.
   *  - NEVER falls back to a hardcoded development key.
   *  - NEVER auto-generates a random key at startup.
   *  - NEVER exposes raw key material in logs or exception messages.
   */
  resolveValidatedEncryptionKey(): Buffer {
    const rawEnv = process.env.TAX_PROVIDER_ENCRYPTION_KEY;

    if (rawEnv === undefined || rawEnv === null || rawEnv.trim() === '') {
      throw new InternalServerErrorException(
        'Tax provider encryption key is not configured. Set TAX_PROVIDER_ENCRYPTION_KEY to a valid 32-byte hex (64 chars) or base64 (44 chars) key.',
      );
    }

    const trimmed = rawEnv.trim();
    let decoded: Buffer | null = null;

    // Format 1: Pure hexadecimal (strictly hex characters, even length)
    if (/^[0-9a-fA-F]+$/.test(trimmed)) {
      if (trimmed.length % 2 !== 0) {
        throw new InternalServerErrorException(
          'Invalid TAX_PROVIDER_ENCRYPTION_KEY encoding: hexadecimal key must have an even number of characters and decode to exactly 32 bytes.',
        );
      }
      decoded = Buffer.from(trimmed, 'hex');
    } else if (/^[A-Za-z0-9+/]+={0,2}$/.test(trimmed) && trimmed.length % 4 === 0) {
      // Format 2: Canonical Base64
      const candidate = Buffer.from(trimmed, 'base64');
      if (candidate.toString('base64') !== trimmed) {
        throw new InternalServerErrorException(
          'Invalid TAX_PROVIDER_ENCRYPTION_KEY encoding: malformed base64 representation.',
        );
      }
      decoded = candidate;
    } else {
      throw new InternalServerErrorException(
        'Invalid TAX_PROVIDER_ENCRYPTION_KEY encoding: key must be valid hex (64 hex chars) or canonical base64 decoding to exactly 32 bytes.',
      );
    }

    if (decoded.length !== REQUIRED_KEY_BYTE_LENGTH) {
      throw new InternalServerErrorException(
        `Invalid TAX_PROVIDER_ENCRYPTION_KEY length: decoded key is ${decoded.length} bytes, but AES-256-GCM requires exactly ${REQUIRED_KEY_BYTE_LENGTH} bytes.`,
      );
    }

    return decoded;
  }

  /**
   * Non-throwing health check verifying whether TAX_PROVIDER_ENCRYPTION_KEY is validly configured.
   * Never exposes key bytes.
   */
  validateEncryptionConfiguration(): { isValid: boolean; reason?: string } {
    try {
      this.resolveValidatedEncryptionKey();
      return { isValid: true };
    } catch (err: any) {
      return { isValid: false, reason: err.message };
    }
  }

  /**
   * Encrypts external provider API credentials using AES-256-GCM before storage.
   * Fails closed if TAX_PROVIDER_ENCRYPTION_KEY is missing or invalid.
   */
  encryptCredentials(credentials: Record<string, string>): { encrypted: string; iv: string } {
    const key = this.resolveValidatedEncryptionKey();
    const iv = crypto.randomBytes(GCM_IV_BYTE_LENGTH);
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    const plaintext = JSON.stringify(credentials);
    let encrypted = cipher.update(plaintext, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const authTag = cipher.getAuthTag().toString('hex');
    return {
      encrypted: `${encrypted}:${authTag}`,
      iv: iv.toString('hex'),
    };
  }

  /**
   * Decrypts stored provider credentials using AES-256-GCM with authentication-tag verification.
   * Fails closed if TAX_PROVIDER_ENCRYPTION_KEY is missing, invalid, wrong, or ciphertext/tag is tampered.
   */
  decryptCredentials(encryptedPayload: string, ivHex: string): Record<string, string> {
    if (encryptedPayload === 'native_builtin' || encryptedPayload === 'unconfigured') {
      return {};
    }

    const key = this.resolveValidatedEncryptionKey();

    const parts = encryptedPayload.split(':');
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      throw new InternalServerErrorException('Malformed encrypted credential payload');
    }
    const [ciphertext, authTagHex] = parts;

    if (!/^[0-9a-fA-F]+$/.test(ivHex) || ivHex.length !== GCM_IV_BYTE_LENGTH * 2) {
      throw new InternalServerErrorException('Invalid encryption IV format');
    }
    if (!/^[0-9a-fA-F]+$/.test(authTagHex) || authTagHex.length !== GCM_AUTH_TAG_BYTE_LENGTH * 2) {
      throw new InternalServerErrorException('Invalid encryption authentication tag format');
    }

    try {
      const decipher = crypto.createDecipheriv(
        'aes-256-gcm',
        key,
        Buffer.from(ivHex, 'hex'),
      );
      decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
      let decrypted = decipher.update(ciphertext, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      return JSON.parse(decrypted);
    } catch {
      // Never log or echo key material or raw ciphertext details in error messages
      throw new InternalServerErrorException(
        'Failed to decrypt tax provider credentials: authentication verification failed (wrong key or tampered payload).',
      );
    }
  }

  /**
   * Executes an external provider call with explicit fallback governance policies:
   *  - APPROVED_MANUAL_CONFIGURATION: Only falls back to MANUAL_ENGINE when
   *    `manualFallbackApproved === true` for the tenant and jurisdiction.
   *  - PROVIDER_REQUIRED: Rejects silently falling back; throws ServiceUnavailableException.
   *  - CALCULATION_UNAVAILABLE: Returns explicit unavailable result without silent manual fallback.
   * Every provider failure and fallback decision is logged to TaxAuditEvent.
   */
  async executeWithResilience<T>(
    providerName: string,
    operation: () => Promise<T>,
    fallback: () => Promise<T>,
    options?: ProviderExecutionOptions,
  ): Promise<{
    result: T | null;
    providerUsed: string;
    fallbackTriggered: boolean;
    fallbackPolicyApplied: TaxFallbackPolicy;
    calculationUnavailable: boolean;
    error?: string;
  }> {
    const timeoutMs = options?.timeoutMs ?? 4000;
    const maxRetries = options?.maxRetries ?? 1;
    const fallbackPolicy: TaxFallbackPolicy =
      options?.fallbackPolicy || 'PROVIDER_REQUIRED';
    const manualFallbackApproved = options?.manualFallbackApproved === true;
    let lastError: string | undefined;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const result = await Promise.race<T>([
          operation(),
          new Promise<never>((_, reject) =>
            setTimeout(
              () => reject(new Error(`Provider ${providerName} exceeded ${timeoutMs}ms timeout`)),
              timeoutMs,
            ),
          ),
        ]);
        return {
          result,
          providerUsed: providerName,
          fallbackTriggered: false,
          fallbackPolicyApplied: fallbackPolicy,
          calculationUnavailable: false,
        };
      } catch (err: any) {
        lastError = err.message;
        this.logger.warn(
          `Tax provider '${providerName}' attempt ${attempt + 1}/${maxRetries + 1} failed: ${err.message}`,
        );
      }
    }

    // Policy 1: APPROVED_MANUAL_CONFIGURATION (requires explicit approval!)
    if (fallbackPolicy === 'APPROVED_MANUAL_CONFIGURATION') {
      if (!manualFallbackApproved) {
        await this.recordProviderAuditEvent({
          organisationId: options?.organisationId,
          actorId: options?.actorId,
          action: 'tax.provider_fallback_blocked',
          providerName,
          jurisdictionCode: options?.jurisdictionCode,
          fallbackPolicy,
          error: lastError,
          notes: `Blocked unapproved manual fallback after '${providerName}' failure for jurisdiction ${options?.jurisdictionCode || 'UNKNOWN'}.`,
        });
        throw new ServiceUnavailableException(
          `External tax provider '${providerName}' failed (${lastError}) and manual fallback has NOT been approved for this tenant and jurisdiction.`,
        );
      }

      this.logger.warn(
        `Applying APPROVED_MANUAL_CONFIGURATION fallback after '${providerName}' failure: ${lastError}`,
      );
      const fallbackResult = await fallback();

      await this.recordProviderAuditEvent({
        organisationId: options?.organisationId,
        actorId: options?.actorId,
        action: 'tax.provider_fallback_executed',
        providerName,
        jurisdictionCode: options?.jurisdictionCode,
        fallbackPolicy,
        error: lastError,
        notes: `Executed approved MANUAL_ENGINE fallback after '${providerName}' failure (${lastError}).`,
      });

      return {
        result: fallbackResult,
        providerUsed: 'MANUAL_ENGINE',
        fallbackTriggered: true,
        fallbackPolicyApplied: fallbackPolicy,
        calculationUnavailable: false,
        error: lastError,
      };
    }

    // Policy 2: CALCULATION_UNAVAILABLE (explicit unavailable status, no silent manual fallback)
    if (fallbackPolicy === 'CALCULATION_UNAVAILABLE') {
      await this.recordProviderAuditEvent({
        organisationId: options?.organisationId,
        actorId: options?.actorId,
        action: 'tax.provider_calculation_unavailable',
        providerName,
        jurisdictionCode: options?.jurisdictionCode,
        fallbackPolicy,
        error: lastError,
        notes: `Tax calculation marked UNAVAILABLE after '${providerName}' failure (${lastError}).`,
      });

      return {
        result: null,
        providerUsed: 'NONE',
        fallbackTriggered: false,
        fallbackPolicyApplied: fallbackPolicy,
        calculationUnavailable: true,
        error: lastError,
      };
    }

    // Policy 3: PROVIDER_REQUIRED (strict fail-closed)
    await this.recordProviderAuditEvent({
      organisationId: options?.organisationId,
      actorId: options?.actorId,
      action: 'tax.provider_required_failure',
      providerName,
      jurisdictionCode: options?.jurisdictionCode,
      fallbackPolicy,
      error: lastError,
      notes: `PROVIDER_REQUIRED policy rejected fallback after '${providerName}' failure (${lastError}).`,
    });

    throw new ServiceUnavailableException(
      `External tax provider '${providerName}' is required by policy and failed: ${lastError}`,
    );
  }

  private async recordProviderAuditEvent(params: {
    organisationId?: string;
    actorId?: string;
    action: string;
    providerName: string;
    jurisdictionCode?: string;
    fallbackPolicy: TaxFallbackPolicy;
    error?: string;
    notes: string;
  }) {
    if (!this.auditService) return;
    await this.auditService.recordEvent({
      organisationId: params.organisationId,
      action: params.action,
      actorId: params.actorId,
      actorType: params.actorId ? 'USER' : 'SYSTEM',
      newState: {
        providerName: params.providerName,
        jurisdictionCode: params.jurisdictionCode || null,
        fallbackPolicy: params.fallbackPolicy,
        error: params.error || null,
      },
      notes: params.notes,
    });
  }

  /**
   * Seeds the primary native manual calculation engine and extensible provider placeholders.
   */
  async seedDefaultProviders(): Promise<void> {
    try {
      const defaults = [
        {
          provider: 'MANUAL_ENGINE',
          displayName: 'FlowReach Native Rule & Rate Engine',
          isEnabled: true,
          isLiveMode: true,
          encryptedCredentials: 'native_builtin',
          credentialIv: 'builtin_iv',
          settings: {
            supportsB2BReverseCharge: true,
            supportsCompoundTax: true,
            supportsExemptions: true,
            precisionMode: 'EXACT_INTEGER_MINOR_UNITS',
            fallbackPolicy: 'APPROVED_MANUAL_CONFIGURATION',
          },
        },
        {
          provider: 'STRIPE_TAX',
          displayName: 'Stripe Tax (External Adapter - Optional)',
          isEnabled: false,
          isLiveMode: false,
          encryptedCredentials: 'unconfigured',
          credentialIv: 'none',
          settings: { timeoutMs: 4000, maxRetries: 1, fallbackPolicy: 'PROVIDER_REQUIRED' },
        },
        {
          provider: 'AVALARA',
          displayName: 'Avalara AvaTax (External Adapter - Optional)',
          isEnabled: false,
          isLiveMode: false,
          encryptedCredentials: 'unconfigured',
          credentialIv: 'none',
          settings: { timeoutMs: 4000, maxRetries: 1, fallbackPolicy: 'PROVIDER_REQUIRED' },
        },
        {
          provider: 'TAXJAR',
          displayName: 'TaxJar SmartCalcs (External Adapter - Optional)',
          isEnabled: false,
          isLiveMode: false,
          encryptedCredentials: 'unconfigured',
          credentialIv: 'none',
          settings: { timeoutMs: 4000, maxRetries: 1, fallbackPolicy: 'PROVIDER_REQUIRED' },
        },
        {
          provider: 'VERTEX',
          displayName: 'Vertex O Series (External Adapter - Optional)',
          isEnabled: false,
          isLiveMode: false,
          encryptedCredentials: 'unconfigured',
          credentialIv: 'none',
          settings: { timeoutMs: 4000, maxRetries: 1, fallbackPolicy: 'PROVIDER_REQUIRED' },
        },
      ];

      for (const p of defaults) {
        const existing = await this.prisma.taxProviderConfiguration.findUnique({
          where: { provider: p.provider },
        });
        if (!existing) {
          await this.prisma.taxProviderConfiguration.create({ data: p });
        }
      }
    } catch (err: any) {
      this.logger.warn(`Tax provider seeding warning: ${err.message}`);
    }
  }

  /**
   * Lists available tax provider configurations with health status (never returns raw credentials).
   */
  async listProviders(): Promise<TaxProviderStatus[]> {
    const list = await this.prisma.taxProviderConfiguration.findMany({
      orderBy: { provider: 'asc' },
    });
    const keyStatus = this.validateEncryptionConfiguration();

    return list.map((p) => {
      const isNative = p.provider === 'MANUAL_ENGINE';
      const hasCreds =
        isNative || (p.encryptedCredentials !== 'unconfigured' && p.encryptedCredentials.includes(':'));
      let healthStatus: TaxProviderStatus['healthStatus'] = 'DISABLED';
      if (!p.isEnabled) {
        healthStatus = hasCreds ? 'DISABLED' : 'UNCONFIGURED';
      } else if (isNative) {
        healthStatus = 'HEALTHY';
      } else if (!keyStatus.isValid) {
        healthStatus = 'UNCONFIGURED';
      } else {
        healthStatus = hasCreds ? 'HEALTHY' : 'MANUAL_FALLBACK';
      }

      const settings = (p.settings as Record<string, any>) || {};
      const fallbackPolicy: TaxFallbackPolicy =
        settings.fallbackPolicy ||
        (isNative ? 'APPROVED_MANUAL_CONFIGURATION' : 'PROVIDER_REQUIRED');

      return {
        provider: p.provider,
        displayName: p.displayName,
        isEnabled: p.isEnabled,
        isLiveMode: p.isLiveMode,
        healthStatus,
        requiresExternalCredentials: !isNative,
        fallbackPolicy,
        settings,
      };
    });
  }

  /**
   * Configures or toggles a tax provider with AES-256-GCM encrypted credentials.
   * Requires valid 32-byte TAX_PROVIDER_ENCRYPTION_KEY whenever credentials are supplied.
   */
  async configureProvider(dto: ConfigureExternalProviderDto) {
    if (!dto.provider) {
      throw new BadRequestException('Provider identifier is required');
    }

    let encryptedCredentials = 'unconfigured';
    let credentialIv = 'none';

    if (dto.provider === 'MANUAL_ENGINE') {
      encryptedCredentials = 'native_builtin';
      credentialIv = 'builtin_iv';
    } else if (dto.credentials && Object.keys(dto.credentials).length > 0) {
      const enc = this.encryptCredentials(dto.credentials);
      encryptedCredentials = enc.encrypted;
      credentialIv = enc.iv;
    }

    const existing = await this.prisma.taxProviderConfiguration.findUnique({
      where: { provider: dto.provider },
    });

    if (existing) {
      return this.prisma.taxProviderConfiguration.update({
        where: { provider: dto.provider },
        data: {
          displayName: dto.displayName || existing.displayName,
          isEnabled: dto.isEnabled,
          ...(dto.isLiveMode !== undefined ? { isLiveMode: dto.isLiveMode } : {}),
          ...(dto.credentials ? { encryptedCredentials, credentialIv } : {}),
          ...(dto.settings ? { settings: dto.settings } : {}),
        },
        select: {
          id: true,
          provider: true,
          displayName: true,
          isEnabled: true,
          isLiveMode: true,
          settings: true,
          updatedAt: true,
        },
      });
    }

    return this.prisma.taxProviderConfiguration.create({
      data: {
        provider: dto.provider,
        displayName: dto.displayName,
        isEnabled: dto.isEnabled,
        isLiveMode: dto.isLiveMode ?? false,
        encryptedCredentials,
        credentialIv,
        settings: dto.settings || { timeoutMs: 4000, maxRetries: 1, fallbackPolicy: 'PROVIDER_REQUIRED' },
      },
      select: {
        id: true,
        provider: true,
        displayName: true,
        isEnabled: true,
        isLiveMode: true,
        settings: true,
        createdAt: true,
      },
    });
  }

  async updateProvider(provider: string, isEnabled: boolean, isLiveMode?: boolean) {
    const existing = await this.prisma.taxProviderConfiguration.findUnique({ where: { provider } });
    if (!existing) {
      throw new NotFoundException(`Tax provider '${provider}' not found`);
    }

    return this.prisma.taxProviderConfiguration.update({
      where: { provider },
      data: {
        isEnabled,
        ...(isLiveMode !== undefined ? { isLiveMode } : {}),
      },
      select: {
        id: true,
        provider: true,
        displayName: true,
        isEnabled: true,
        isLiveMode: true,
        settings: true,
        updatedAt: true,
      },
    });
  }
}

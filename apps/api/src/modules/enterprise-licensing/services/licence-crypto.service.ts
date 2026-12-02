// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 8: CRYPTOGRAPHIC LICENCE SIGNING & KEY SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  Injectable,
  Logger,
  InternalServerErrorException,
  BadRequestException,
  NotFoundException,
  ConflictException,
  Optional,
} from '@nestjs/common';
import * as crypto from 'crypto';
import {
  CanonicalLicencePayload,
  LICENCE_AUDIT_ACTIONS,
} from '@flowreach/shared';
import { PrismaService } from '../../../prisma/prisma.service';
import { LicenceAuditService } from './licence-audit.service';

const REQUIRED_KEY_BYTE_LENGTH = 32;
const GCM_IV_BYTE_LENGTH = 12;
const GCM_AUTH_TAG_BYTE_LENGTH = 16;

@Injectable()
export class LicenceCryptoService {
  private readonly logger = new Logger(LicenceCryptoService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly auditService?: LicenceAuditService,
  ) {}

  /**
   * Strictly resolves LICENCE_SIGNING_MASTER_KEY as an exact 32-byte key for AES-256-GCM.
   * Fail-closed security mandate:
   *  - NEVER falls back to JWT_SECRET.
   *  - NEVER falls back to any hardcoded literal.
   *  - NEVER auto-generates a key at runtime.
   */
  resolveValidatedMasterKey(): Buffer {
    const rawEnv = process.env.LICENCE_SIGNING_MASTER_KEY;

    if (rawEnv === undefined || rawEnv === null || rawEnv.trim() === '') {
      throw new InternalServerErrorException(
        'Licence signing master key is not configured. Set LICENCE_SIGNING_MASTER_KEY to a valid 32-byte hex (64 chars) or canonical base64 (44 chars) key.',
      );
    }

    const trimmed = rawEnv.trim();
    let decoded: Buffer;

    if (/^[0-9a-fA-F]+$/.test(trimmed)) {
      if (trimmed.length % 2 !== 0) {
        throw new InternalServerErrorException(
          'Invalid LICENCE_SIGNING_MASTER_KEY encoding: hexadecimal key must have an even number of characters.',
        );
      }
      decoded = Buffer.from(trimmed, 'hex');
    } else if (/^[A-Za-z0-9+/]+={0,2}$/.test(trimmed) && trimmed.length % 4 === 0) {
      const candidate = Buffer.from(trimmed, 'base64');
      if (candidate.toString('base64') !== trimmed) {
        throw new InternalServerErrorException(
          'Invalid LICENCE_SIGNING_MASTER_KEY encoding: malformed base64 representation.',
        );
      }
      decoded = candidate;
    } else {
      throw new InternalServerErrorException(
        'Invalid LICENCE_SIGNING_MASTER_KEY encoding: key must be 64-char hex or 44-char canonical base64.',
      );
    }

    if (decoded.length !== REQUIRED_KEY_BYTE_LENGTH) {
      throw new InternalServerErrorException(
        `Invalid LICENCE_SIGNING_MASTER_KEY length: decoded key is ${decoded.length} bytes, expected ${REQUIRED_KEY_BYTE_LENGTH} bytes.`,
      );
    }

    return decoded;
  }

  validateMasterKeyConfiguration(): { isValid: boolean; reason?: string } {
    try {
      this.resolveValidatedMasterKey();
      return { isValid: true };
    } catch (err: any) {
      return { isValid: false, reason: err.message };
    }
  }

  encryptPrivateKeyPem(privateKeyPem: string): { encrypted: string; iv: string } {
    const key = this.resolveValidatedMasterKey();
    const iv = crypto.randomBytes(GCM_IV_BYTE_LENGTH);
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    let encrypted = cipher.update(privateKeyPem, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const authTag = cipher.getAuthTag().toString('hex');
    return {
      encrypted: `${encrypted}:${authTag}`,
      iv: iv.toString('hex'),
    };
  }

  decryptPrivateKeyPem(encryptedData: string, ivHex: string): string {
    const key = this.resolveValidatedMasterKey();
    const parts = (encryptedData || '').split(':');
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      throw new InternalServerErrorException(
        'Stored signing key material is malformed or corrupted.',
      );
    }
    const [ciphertextHex, authTagHex] = parts;
    const iv = Buffer.from(ivHex, 'hex');
    if (iv.length !== GCM_IV_BYTE_LENGTH) {
      throw new InternalServerErrorException('Invalid stored signing key IV length.');
    }
    const authTag = Buffer.from(authTagHex, 'hex');
    if (authTag.length !== GCM_AUTH_TAG_BYTE_LENGTH) {
      throw new InternalServerErrorException('Invalid stored signing key GCM auth tag.');
    }

    try {
      const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
      decipher.setAuthTag(authTag);
      let decrypted = decipher.update(ciphertextHex, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      return decrypted;
    } catch {
      throw new InternalServerErrorException(
        'Failed to decrypt Ed25519 signing private key. Verify LICENCE_SIGNING_MASTER_KEY matches the encrypting key.',
      );
    }
  }

  /**
   * Generates a fresh asymmetric Ed25519 key pair, encrypts its PKCS#8 private key
   * at rest with AES-256-GCM, and optionally promotes it as primary.
   */
  async generateSigningKeyPair(
    input: { keyId?: string; setAsPrimary?: boolean },
    actorId?: string,
  ) {
    // Fail-closed check before touching database
    this.resolveValidatedMasterKey();

    const keyId =
      input.keyId?.trim() ||
      `flr-ed25519-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${crypto
        .randomBytes(3)
        .toString('hex')}`;

    const existing = await this.prisma.licenceSigningKey.findUnique({
      where: { keyId },
    });
    if (existing) {
      throw new ConflictException(`Signing key ID '${keyId}' already exists.`);
    }

    const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519', {
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });

    const { encrypted, iv } = this.encryptPrivateKeyPem(privateKey);

    const shouldBePrimary =
      input.setAsPrimary !== undefined
        ? input.setAsPrimary
        : (await this.prisma.licenceSigningKey.count({
            where: { status: 'ACTIVE', isPrimary: true },
          })) === 0;

    if (shouldBePrimary) {
      await this.prisma.licenceSigningKey.updateMany({
        where: { isPrimary: true },
        data: { isPrimary: false },
      });
    }

    const created = await this.prisma.licenceSigningKey.create({
      data: {
        keyId,
        algorithm: 'ED25519',
        publicKeyPem: publicKey,
        encryptedPrivateKey: encrypted,
        privateKeyIv: iv,
        status: 'ACTIVE',
        isPrimary: shouldBePrimary,
        createdByUserId: actorId ?? null,
      },
    });

    await this.auditService?.record({
      action: LICENCE_AUDIT_ACTIONS.KEY_GENERATED,
      actorType: actorId ? 'ADMIN' : 'SYSTEM',
      actorId,
      details: { keyId: created.keyId, algorithm: created.algorithm, isPrimary: created.isPrimary },
    });

    this.logger.log(`Generated Ed25519 signing key ${created.keyId} (primary=${created.isPrimary})`);
    return this.sanitizeKeyRecord(created);
  }

  /**
   * Rotates the active primary Ed25519 signing key: prior primary keys remain usable
   * ONLY for signature verification (unless revoked), while new licences sign with the new key.
   */
  async rotateSigningKey(newKeyId?: string, actorId?: string) {
    this.resolveValidatedMasterKey();

    await this.prisma.licenceSigningKey.updateMany({
      where: { status: 'ACTIVE', isPrimary: true },
      data: {
        status: 'ROTATED',
        isPrimary: false,
        rotatedAt: new Date(),
      },
    });

    const generated = await this.generateSigningKeyPair(
      { keyId: newKeyId, setAsPrimary: true },
      actorId,
    );

    await this.auditService?.record({
      action: LICENCE_AUDIT_ACTIONS.KEY_ROTATED,
      actorType: actorId ? 'ADMIN' : 'SYSTEM',
      actorId,
      details: { newPrimaryKeyId: generated.keyId },
    });

    return generated;
  }

  async revokeSigningKey(keyId: string, reason: string, actorId?: string) {
    const keyRecord = await this.prisma.licenceSigningKey.findUnique({
      where: { keyId },
    });
    if (!keyRecord) {
      throw new NotFoundException(`Signing key '${keyId}' not found.`);
    }
    if (keyRecord.status === 'REVOKED') {
      throw new BadRequestException(`Signing key '${keyId}' is already revoked.`);
    }

    const updated = await this.prisma.licenceSigningKey.update({
      where: { id: keyRecord.id },
      data: {
        status: 'REVOKED',
        isPrimary: false,
        revokedAt: new Date(),
        revocationReason: reason,
      },
    });

    await this.auditService?.record({
      action: LICENCE_AUDIT_ACTIONS.KEY_REVOKED,
      actorType: actorId ? 'ADMIN' : 'SYSTEM',
      actorId,
      details: { keyId: updated.keyId, reason },
    });

    return this.sanitizeKeyRecord(updated);
  }

  async getPrimaryActiveSigningKey() {
    return this.prisma.licenceSigningKey.findFirst({
      where: { status: 'ACTIVE', isPrimary: true },
      orderBy: { activatedAt: 'desc' },
    });
  }

  async listSigningKeys() {
    const keys = await this.prisma.licenceSigningKey.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { licences: true },
        },
      },
    });
    return keys.map((k) => this.sanitizeKeyRecord(k));
  }

  /**
   * Produces deterministic canonical JSON across arbitrary nested objects/arrays
   * so SHA-256 digests and Ed25519 signatures verify consistently everywhere.
   */
  canonicalizePayload(value: any): string {
    if (value === null || typeof value !== 'object') {
      return JSON.stringify(value);
    }
    if (Array.isArray(value)) {
      return '[' + value.map((item) => this.canonicalizePayload(item)).join(',') + ']';
    }
    const keys = Object.keys(value).sort();
    const entries = keys.map(
      (k) => `${JSON.stringify(k)}:${this.canonicalizePayload(value[k])}`,
    );
    return `{${entries.join(',')}}`;
  }

  computePayloadHash(payload: CanonicalLicencePayload | Record<string, any>): string {
    const canonical = this.canonicalizePayload(payload);
    return crypto.createHash('sha256').update(canonical, 'utf8').digest('hex');
  }

  signCanonicalPayload(
    payload: CanonicalLicencePayload,
    keyRecord: {
      keyId: string;
      status: string;
      encryptedPrivateKey: string;
      privateKeyIv: string;
    },
  ): { payloadHash: string; digitalSignature: string } {
    if (keyRecord.status !== 'ACTIVE') {
      throw new BadRequestException(
        `Cannot sign licence using non-active signing key '${keyRecord.keyId}' (status=${keyRecord.status}).`,
      );
    }

    const privateKeyPem = this.decryptPrivateKeyPem(
      keyRecord.encryptedPrivateKey,
      keyRecord.privateKeyIv,
    );
    const canonical = this.canonicalizePayload(payload);
    const payloadHash = crypto.createHash('sha256').update(canonical, 'utf8').digest('hex');
    const signature = crypto
      .sign(null, Buffer.from(canonical, 'utf8'), privateKeyPem)
      .toString('base64');

    return { payloadHash, digitalSignature: signature };
  }

  verifySignatureOffline(
    payload: Record<string, any>,
    expectedPayloadHash: string,
    digitalSignatureBase64: string,
    publicKeyPem: string,
  ): { payloadHashValid: boolean; signatureValid: boolean } {
    try {
      const canonical = this.canonicalizePayload(payload);
      const actualHash = crypto.createHash('sha256').update(canonical, 'utf8').digest('hex');
      const payloadHashValid =
        typeof expectedPayloadHash === 'string' &&
        expectedPayloadHash.length === 64 &&
        crypto.timingSafeEqual(
          Buffer.from(actualHash, 'utf8'),
          Buffer.from(expectedPayloadHash, 'utf8'),
        );

      const signatureBuf = Buffer.from(digitalSignatureBase64 || '', 'base64');
      const signatureValid =
        signatureBuf.length > 0 &&
        crypto.verify(null, Buffer.from(canonical, 'utf8'), publicKeyPem, signatureBuf);

      return { payloadHashValid, signatureValid };
    } catch {
      return { payloadHashValid: false, signatureValid: false };
    }
  }

  generateLicenceKeyString(): string {
    const raw = crypto.randomBytes(8).toString('hex').toUpperCase();
    return `FLR-ENT-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}-${raw.slice(12, 16)}`;
  }

  computeNodeFingerprint(input: {
    nodeFingerprint?: string;
    hostname?: string;
    cpuCores?: number;
    macHash?: string;
    environmentType: string;
  }): string {
    if (input.nodeFingerprint && input.nodeFingerprint.trim().length >= 8) {
      return input.nodeFingerprint.trim();
    }
    const seed = [
      input.hostname || 'unknown-host',
      String(input.cpuCores || 0),
      input.macHash || 'no-mac',
      input.environmentType,
    ].join('|');
    return crypto.createHash('sha256').update(seed).digest('hex');
  }

  sanitizeKeyRecord(record: any) {
    return {
      id: record.id,
      keyId: record.keyId,
      algorithm: record.algorithm,
      publicKeyPem: record.publicKeyPem,
      status: record.status,
      isPrimary: record.isPrimary,
      activatedAt: record.activatedAt,
      rotatedAt: record.rotatedAt,
      revokedAt: record.revokedAt,
      revocationReason: record.revocationReason,
      createdByUserId: record.createdByUserId,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
      licenceCount: record._count?.licences ?? undefined,
    };
  }
}

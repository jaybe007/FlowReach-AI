// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW CREDENTIAL SERVICE
// Secure AES-256-GCM Credential Encryption, Secret Redaction & Token Management
// ==============================================================================

import {
  Injectable,
  Logger,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { IConnectorCredentials } from '@flowreach/shared';
import { resolveValidated32ByteKey } from '../../../common/crypto/encryption-key.util';

@Injectable()
export class EnterpriseWorkflowCredentialService {
  private readonly logger = new Logger(EnterpriseWorkflowCredentialService.name);
  private readonly algorithm = 'aes-256-gcm';

  // Sensitive field names to automatically mask
  private readonly sensitivePatterns = [
    /api[-_]?key/i,
    /client[-_]?secret/i,
    /password/i,
    /access[-_]?token/i,
    /refresh[-_]?token/i,
    /private[-_]?key/i,
    /secret/i,
    /token/i,
    /authorization/i,
    /auth[-_]?bearer/i,
  ];

  private resolveKey(): Buffer {
    return resolveValidated32ByteKey(
      'WORKFLOW_CREDENTIAL_KEY',
      process.env.WORKFLOW_CREDENTIAL_KEY,
    );
  }

  /**
   * Encrypts a plaintext credentials dictionary using AES-256-GCM.
   * Returns encrypted payload, initialization vector (hex), and auth tag (hex).
   */
  public encryptCredentials(credentials: Record<string, any>): {
    encryptedCredentials: string;
    iv: string;
    authTag: string;
  } {
    const key = this.resolveKey();
    try {
      const plaintext = JSON.stringify(credentials);
      const iv = crypto.randomBytes(16);
      const cipher = crypto.createCipheriv(this.algorithm, key, iv);

      let encrypted = cipher.update(plaintext, 'utf8', 'hex');
      encrypted += cipher.final('hex');

      const authTag = cipher.getAuthTag().toString('hex');

      return {
        encryptedCredentials: `${encrypted}:${authTag}`,
        iv: iv.toString('hex'),
        authTag,
      };
    } catch (err: any) {
      if (err instanceof InternalServerErrorException) throw err;
      this.logger.error(`Credential encryption failed: ${err.message}`, err.stack);
      throw new BadRequestException('Failed to securely encrypt connector credentials');
    }
  }

  /**
   * Decrypts an encrypted credentials payload using AES-256-GCM.
   */
  public decryptCredentials(
    encryptedCredentials: string,
    ivHex: string,
    providedAuthTagHex?: string,
  ): Record<string, any> {
    const key = this.resolveKey();
    try {
      let cipherText = encryptedCredentials;
      let authTagHex = providedAuthTagHex;

      // Handle combined format `ciphertext:authTag`
      if (encryptedCredentials.includes(':')) {
        const parts = encryptedCredentials.split(':');
        cipherText = parts[0];
        authTagHex = parts[1];
      }

      if (!authTagHex) {
        throw new BadRequestException('Missing authentication tag for credential decryption');
      }

      const iv = Buffer.from(ivHex, 'hex');
      const authTag = Buffer.from(authTagHex, 'hex');
      const decipher = crypto.createDecipheriv(this.algorithm, key, iv);
      decipher.setAuthTag(authTag);

      let decrypted = decipher.update(cipherText, 'hex', 'utf8');
      decrypted += decipher.final('utf8');

      return JSON.parse(decrypted);
    } catch (err: any) {
      if (err instanceof InternalServerErrorException) throw err;
      this.logger.error(`Credential decryption failed: ${err.message}`);
      throw new BadRequestException('Invalid or corrupted credentials payload');
    }
  }

  /**
   * Recursively sanitizes data, replacing sensitive credential values with masked strings.
   * Safe for logging and public API responses.
   */
  public maskSensitiveData(data: any): any {
    if (data === null || data === undefined) {
      return data;
    }

    if (typeof data === 'string') {
      return data;
    }

    if (Array.isArray(data)) {
      return data.map((item) => this.maskSensitiveData(item));
    }

    if (typeof data === 'object') {
      const sanitized: Record<string, any> = {};
      for (const [key, value] of Object.entries(data)) {
        if (this.isSensitiveKey(key)) {
          sanitized[key] = typeof value === 'string' && value.length > 8
            ? `${value.substring(0, 3)}...${value.substring(value.length - 2)} (REDACTED)`
            : '********';
        } else if (typeof value === 'object' && value !== null) {
          sanitized[key] = this.maskSensitiveData(value);
        } else {
          sanitized[key] = value;
        }
      }
      return sanitized;
    }

    return data;
  }

  /**
   * Checks whether a field name corresponds to sensitive credentials.
   */
  public isSensitiveKey(key: string): boolean {
    if (/^non[-_]?secret/i.test(key)) return false;
    return this.sensitivePatterns.some((pattern) => pattern.test(key));
  }

  /**
   * Checks if an OAuth 2.0 token is expired or expiring within bufferSeconds.
   */
  public isTokenExpired(tokenExpiresAt?: string | Date | null, bufferSeconds = 60): boolean {
    if (!tokenExpiresAt) return false;
    const expires = new Date(tokenExpiresAt).getTime();
    const threshold = Date.now() + bufferSeconds * 1000;
    return expires <= threshold;
  }
}

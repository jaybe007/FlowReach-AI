// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5: PAYMENT SECURITY SERVICE
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  Injectable,
  Logger,
  BadRequestException,
  UnauthorizedException,
  InternalServerErrorException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { resolveValidated32ByteKey } from '../../../common/crypto/encryption-key.util';

export interface EncryptedData {
  cipherText: string;
  ivHex: string;
  authTagHex: string;
}

@Injectable()
export class PaymentSecurityService {
  private readonly logger = new Logger(PaymentSecurityService.name);
  private readonly algorithm = 'aes-256-gcm';

  private resolveMasterKey(): Buffer {
    return resolveValidated32ByteKey('PAYMENT_ENCRYPTION_KEY', process.env.PAYMENT_ENCRYPTION_KEY);
  }

  /**
   * Encrypts sensitive payment gateway credentials using AES-256-GCM.
   */
  public encryptSecret(plainSecret: string): EncryptedData {
    const masterKey = this.resolveMasterKey();
    try {
      const iv = crypto.randomBytes(16);
      const cipher = crypto.createCipheriv(this.algorithm, masterKey, iv);

      let encrypted = cipher.update(plainSecret, 'utf8', 'hex');
      encrypted += cipher.final('hex');

      const authTag = cipher.getAuthTag().toString('hex');

      return {
        cipherText: encrypted,
        ivHex: iv.toString('hex'),
        authTagHex: authTag,
      };
    } catch (err: any) {
      if (err instanceof InternalServerErrorException) throw err;
      this.logger.error(`Payment secret encryption failed: ${err.message}`, err.stack);
      throw new BadRequestException('Failed to encrypt payment gateway credentials');
    }
  }

  /**
   * Decrypts AES-256-GCM encrypted payment gateway credentials.
   */
  public decryptSecret(cipherText: string, ivHex: string, authTagHex: string): string {
    const masterKey = this.resolveMasterKey();
    try {
      const iv = Buffer.from(ivHex, 'hex');
      const authTag = Buffer.from(authTagHex, 'hex');
      const decipher = crypto.createDecipheriv(this.algorithm, masterKey, iv);
      decipher.setAuthTag(authTag);

      let decrypted = decipher.update(cipherText, 'hex', 'utf8');
      decrypted += decipher.final('utf8');

      return decrypted;
    } catch (err: any) {
      if (err instanceof InternalServerErrorException) throw err;
      this.logger.error(`Payment secret decryption failed: ${err.message}`);
      throw new UnauthorizedException('Failed to authenticate and decrypt payment gateway credentials');
    }
  }

  /**
   * Verifies Paystack HMAC SHA-512 webhook signature.
   */
  public verifyPaystackSignature(rawBody: string | Buffer, signature: string, secretKey: string): boolean {
    if (!signature || !secretKey) return false;
    const computed = crypto.createHmac('sha512', secretKey).update(rawBody).digest('hex');
    try {
      return crypto.timingSafeEqual(Buffer.from(signature, 'utf8'), Buffer.from(computed, 'utf8'));
    } catch {
      return false;
    }
  }

  /**
   * Verifies Flutterwave secret hash verification header.
   */
  public verifyFlutterwaveSignature(receivedHash: string, secretHash: string): boolean {
    if (!receivedHash || !secretHash) return false;
    try {
      return crypto.timingSafeEqual(Buffer.from(receivedHash, 'utf8'), Buffer.from(secretHash, 'utf8'));
    } catch {
      return false;
    }
  }

  /**
   * Verifies Stripe webhook timestamped HMAC SHA-256 signature (Stripe-Signature header).
   */
  public verifyStripeSignature(rawBody: string | Buffer, stripeSignatureHeader: string, endpointSecret: string): boolean {
    if (!stripeSignatureHeader || !endpointSecret) return false;

    // Header format: t=1614552222,v1=5257a869e7ecebeda32affa62cd4908f483a625bd6634f94077c1f7a4236883f
    const elements = stripeSignatureHeader.split(',');
    let timestamp = '';
    const signatures: string[] = [];

    for (const item of elements) {
      const [key, value] = item.trim().split('=');
      if (key === 't') timestamp = value;
      if (key === 'v1') signatures.push(value);
    }

    if (!timestamp || signatures.length === 0) return false;

    // Prevent replay attacks (allow 5-minute clock drift)
    const now = Math.floor(Date.now() / 1000);
    const eventTime = parseInt(timestamp, 10);
    if (Math.abs(now - eventTime) > 300) {
      this.logger.warn(`Stripe webhook signature timestamp expired: delta ${Math.abs(now - eventTime)}s`);
      return false;
    }

    const signedPayload = `${timestamp}.${typeof rawBody === 'string' ? rawBody : rawBody.toString('utf8')}`;
    const expectedSignature = crypto.createHmac('sha256', endpointSecret).update(signedPayload).digest('hex');

    return signatures.some((sig) => {
      try {
        return crypto.timingSafeEqual(Buffer.from(sig, 'utf8'), Buffer.from(expectedSignature, 'utf8'));
      } catch {
        return false;
      }
    });
  }

  /**
   * Redacts sensitive fields from objects before logging or returning in responses.
   */
  public redactSensitiveData(obj: Record<string, any>): Record<string, any> {
    if (!obj || typeof obj !== 'object') return obj;
    const sensitiveKeys = ['secret', 'key', 'password', 'token', 'auth', 'card', 'cvv', 'cvc'];
    const redacted: Record<string, any> = {};

    for (const [key, value] of Object.entries(obj)) {
      const lower = key.toLowerCase();
      if (sensitiveKeys.some((s) => lower.includes(s))) {
        redacted[key] = '[REDACTED]';
      } else if (value && typeof value === 'object' && !Array.isArray(value)) {
        redacted[key] = this.redactSensitiveData(value);
      } else {
        redacted[key] = value;
      }
    }
    return redacted;
  }
}

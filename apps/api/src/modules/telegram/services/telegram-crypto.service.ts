import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

@Injectable()
export class TelegramCryptoService {
  private readonly logger = new Logger(TelegramCryptoService.name);
  private readonly algorithm = 'aes-256-gcm';
  private readonly masterKey: Buffer;

  constructor(private readonly configService: ConfigService) {
    const rawKey =
      this.configService.get<string>('TELEGRAM_CRYPTO_KEY') ||
      this.configService.get<string>('JWT_SECRET') ||
      'flowreach-ai-telegram-master-secret-key-default-2026';
    
    // Create a 32-byte key using sha256
    this.masterKey = crypto.createHash('sha256').update(rawKey).digest();
  }

  encryptToken(token: string): { encryptedToken: string; tokenIv: string } {
    const iv = crypto.randomBytes(12); // 12-byte IV for GCM
    const cipher = crypto.createCipheriv(this.algorithm, this.masterKey, iv);

    let encrypted = cipher.update(token, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const authTag = cipher.getAuthTag().toString('hex');

    // Combine encrypted text with authTag separated by colon
    const fullCipher = `${encrypted}:${authTag}`;

    return {
      encryptedToken: fullCipher,
      tokenIv: iv.toString('hex'),
    };
  }

  decryptToken(encryptedToken: string, tokenIv: string): string {
    try {
      const [encrypted, authTagHex] = encryptedToken.split(':');
      if (!encrypted || !authTagHex) {
        throw new Error('Malformed encrypted token payload');
      }

      const iv = Buffer.from(tokenIv, 'hex');
      const authTag = Buffer.from(authTagHex, 'hex');

      const decipher = crypto.createDecipheriv(this.algorithm, this.masterKey, iv);
      decipher.setAuthTag(authTag);

      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');

      return decrypted;
    } catch (err: any) {
      this.logger.error(`Token decryption failed: ${err.message}`);
      throw new Error('Unable to decrypt Telegram Bot API token');
    }
  }

  generateWebhookSecret(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  generateLinkingToken(): string {
    return crypto.randomBytes(16).toString('hex');
  }
}

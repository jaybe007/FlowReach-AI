import { Injectable, Logger, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { resolveValidated32ByteKey } from '../../../common/crypto/encryption-key.util';

@Injectable()
export class TelegramCryptoService {
  private readonly logger = new Logger(TelegramCryptoService.name);
  private readonly algorithm = 'aes-256-gcm';

  constructor(private readonly configService: ConfigService) {}

  private resolveMasterKey(): Buffer {
    return resolveValidated32ByteKey(
      'TELEGRAM_CRYPTO_KEY',
      this.configService.get<string>('TELEGRAM_CRYPTO_KEY') || process.env.TELEGRAM_CRYPTO_KEY,
    );
  }

  encryptToken(token: string): { encryptedToken: string; tokenIv: string } {
    const masterKey = this.resolveMasterKey();
    const iv = crypto.randomBytes(12); // 12-byte IV for GCM
    const cipher = crypto.createCipheriv(this.algorithm, masterKey, iv);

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
    const masterKey = this.resolveMasterKey();
    try {
      const [encrypted, authTagHex] = encryptedToken.split(':');
      if (!encrypted || !authTagHex) {
        throw new Error('Malformed encrypted token payload');
      }

      const iv = Buffer.from(tokenIv, 'hex');
      const authTag = Buffer.from(authTagHex, 'hex');

      const decipher = crypto.createDecipheriv(this.algorithm, masterKey, iv);
      decipher.setAuthTag(authTag);

      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');

      return decrypted;
    } catch (err: any) {
      if (err instanceof InternalServerErrorException) throw err;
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

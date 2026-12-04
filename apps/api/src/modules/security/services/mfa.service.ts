import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  Logger,
  Optional,
} from '@nestjs/common';
import * as crypto from 'crypto';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { IMfaSetupResponse } from '@flowreach/shared';

@Injectable()
export class MfaService {
  private readonly logger = new Logger(MfaService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly auditService?: AuditService,
  ) {}

  /**
   * Generates a new TOTP secret, backup codes, and QR code URL for user
   */
  async generateMfaSetup(userId: string, email: string): Promise<IMfaSetupResponse> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User not found');

    // 1. Generate 20-byte cryptographically secure secret and base32 encode
    const secretBuffer = crypto.randomBytes(20);
    const secret = this.base32Encode(secretBuffer);

    // 2. Generate 8-character single-use recovery codes
    const plainRecoveryCodes: string[] = [];
    const hashedRecoveryCodes: string[] = [];
    for (let i = 0; i < 8; i++) {
      const code = crypto.randomBytes(4).toString('hex').toUpperCase(); // e.g. 'A1B2C3D4'
      plainRecoveryCodes.push(code);
      hashedRecoveryCodes.push(crypto.createHash('sha256').update(code).digest('hex'));
    }

    // 3. Temporarily stage the secret on user profile
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        mfaSecret: secret,
        mfaRecoveryCodes: hashedRecoveryCodes as any,
      },
    });

    const issuer = 'FlowReach%20AI';
    const otpauthUrl = `otpauth://totp/${issuer}:${encodeURIComponent(email)}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(otpauthUrl)}`;

    return {
      secret,
      qrCodeUrl,
      otpauthUrl,
      recoveryCodes: plainRecoveryCodes,
    };
  }

  /**
   * Verifies initial TOTP code to confirm authenticator app setup and permanently enables MFA
   */
  async verifyAndEnableMfa(userId: string, code: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.mfaSecret) {
      throw new BadRequestException('MFA setup has not been initiated for this account');
    }

    const isValid = this.verifyTotp(user.mfaSecret, code);
    if (!isValid) {
      throw new BadRequestException('Invalid TOTP verification code. Please check your authenticator clock.');
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        mfaEnabled: true,
      },
    });

    this.logger.log(`MFA successfully enabled for user ${userId}`);
    await this.auditService?.log({
      userId,
      action: 'auth.mfa_enabled',
      resource: 'user',
      resourceId: userId,
      details: { email: user.email },
    });
    return true;
  }

  /**
   * Verifies TOTP code or consumes a recovery code during sign-in
   */
  async verifyMfaCode(userId: string, code: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.mfaSecret) return false;

    // Check TOTP code
    const isTotpValid = this.verifyTotp(user.mfaSecret, code);
    if (isTotpValid) return true;

    // Check backup recovery code
    const trimmed = code.trim().toUpperCase();
    const codeHash = crypto.createHash('sha256').update(trimmed).digest('hex');
    const recoveryCodes = (user.mfaRecoveryCodes as string[]) || [];

    if (recoveryCodes.includes(codeHash)) {
      // Consume the recovery code (single use)
      const remaining = recoveryCodes.filter((c) => c !== codeHash);
      await this.prisma.user.update({
        where: { id: userId },
        data: { mfaRecoveryCodes: remaining as any },
      });
      this.logger.warn(`User ${userId} consumed a single-use MFA recovery code. ${remaining.length} remaining.`);
      return true;
    }

    return false;
  }

  /**
   * Disables MFA with password and TOTP confirmation
   */
  async disableMfa(userId: string, passwordConfirm: string, code: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User not found');

    const isPasswordValid = await bcrypt.compare(passwordConfirm, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid password confirmation');
    }

    if (user.mfaEnabled && user.mfaSecret) {
      const isMfaValid = await this.verifyMfaCode(userId, code);
      if (!isMfaValid) {
        throw new BadRequestException('Invalid MFA authentication code');
      }
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        mfaEnabled: false,
        mfaSecret: null,
        mfaRecoveryCodes: [],
      },
    });

    this.logger.log(`MFA disabled for user ${userId}`);
    await this.auditService?.log({
      userId,
      action: 'auth.mfa_disabled',
      resource: 'user',
      resourceId: userId,
      details: { email: user.email },
    });
    return true;
  }

  /**
   * Regenerates a fresh set of recovery codes
   */
  async regenerateRecoveryCodes(userId: string, code?: string): Promise<string[]> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.mfaEnabled || !user.mfaSecret) {
      throw new BadRequestException('MFA must be active to generate recovery codes');
    }

    if (code) {
      const isValid = this.verifyTotp(user.mfaSecret, code);
      if (!isValid) {
        throw new BadRequestException('Invalid TOTP verification code');
      }
    }

    const plainRecoveryCodes: string[] = [];
    const hashedRecoveryCodes: string[] = [];
    for (let i = 0; i < 8; i++) {
      const generated = crypto.randomBytes(4).toString('hex').toUpperCase();
      plainRecoveryCodes.push(generated);
      hashedRecoveryCodes.push(crypto.createHash('sha256').update(generated).digest('hex'));
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { mfaRecoveryCodes: hashedRecoveryCodes as any },
    });

    await this.auditService?.log({
      userId,
      action: 'auth.mfa_recovery_regenerated',
      resource: 'user',
      resourceId: userId,
      details: { email: user.email, count: plainRecoveryCodes.length },
    });

    return plainRecoveryCodes;
  }

  // ==================== RFC 6238 TOTP ENGINE ====================

  verifyTotp(base32Secret: string, token: string, window = 1): boolean {
    if (!token || token.length !== 6) return false;
    const currentCounter = Math.floor(Date.now() / 1000 / 30);

    for (let i = -window; i <= window; i++) {
      const generated = this.generateTotpForCounter(base32Secret, currentCounter + i);
      if (generated === token) {
        return true;
      }
    }
    return false;
  }

  private generateTotpForCounter(base32Secret: string, counter: number): string {
    const key = this.base32Decode(base32Secret);
    const counterBuffer = Buffer.alloc(8);
    counterBuffer.writeBigInt64BE(BigInt(counter));

    const hmac = crypto.createHmac('sha1', key).update(counterBuffer).digest();
    const offset = hmac[hmac.length - 1] & 0x0f;
    const binary =
      ((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff);

    const otp = binary % 1000000;
    return otp.toString().padStart(6, '0');
  }

  private base32Encode(buffer: Buffer): string {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    let bits = 0;
    let value = 0;
    let output = '';

    for (let i = 0; i < buffer.length; i++) {
      value = (value << 8) | buffer[i];
      bits += 8;
      while (bits >= 5) {
        output += alphabet[(value >>> (bits - 5)) & 31];
        bits -= 5;
      }
    }
    if (bits > 0) {
      output += alphabet[(value << (5 - bits)) & 31];
    }
    return output;
  }

  private base32Decode(base32: string): Buffer {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    let bits = 0;
    let value = 0;
    const bytes: number[] = [];

    for (let i = 0; i < base32.length; i++) {
      const idx = alphabet.indexOf(base32[i].toUpperCase());
      if (idx === -1) continue;
      value = (value << 5) | idx;
      bits += 5;
      if (bits >= 8) {
        bytes.push((value >>> (bits - 8)) & 255);
        bits -= 8;
      }
    }
    return Buffer.from(bytes);
  }
}

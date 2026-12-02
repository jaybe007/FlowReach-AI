// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7.11A (SEC-01): TAX PROVIDER ENCRYPTION SECURITY SPEC
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import * as crypto from 'crypto';
import { InternalServerErrorException } from '@nestjs/common';
import { TaxProviderService } from './tax-provider.service';

describe('Phase 22, Stage 7.11A (SEC-01): TaxProviderService Fail-Closed AES-256-GCM Encryption Security', () => {
  const originalTaxKey = process.env.TAX_PROVIDER_ENCRYPTION_KEY;
  const originalJwtSecret = process.env.JWT_SECRET;
  const originalNodeEnv = process.env.NODE_ENV;

  const prismaMock: any = {
    taxProviderConfiguration: {
      findUnique: jest.fn(),
      findMany: jest.fn().mockResolvedValue([]),
      create: jest.fn(),
      update: jest.fn(),
    },
  };

  // Ephemeral test-only 32-byte keys generated strictly at test runtime (never committed secrets)
  const validHexKeyA = crypto.randomBytes(32).toString('hex');
  const validHexKeyB = crypto.randomBytes(32).toString('hex');
  const validBase64Key = crypto.randomBytes(32).toString('base64');

  afterEach(() => {
    if (originalTaxKey === undefined) delete process.env.TAX_PROVIDER_ENCRYPTION_KEY;
    else process.env.TAX_PROVIDER_ENCRYPTION_KEY = originalTaxKey;

    if (originalJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalJwtSecret;

    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  });

  describe('Strict 32-Byte Key Validation & Zero Fallback Guarantees', () => {
    it('1. Missing TAX_PROVIDER_ENCRYPTION_KEY must fail closed', () => {
      delete process.env.TAX_PROVIDER_ENCRYPTION_KEY;
      delete process.env.JWT_SECRET;
      const svc = new TaxProviderService(prismaMock);

      expect(() => svc.resolveValidatedEncryptionKey()).toThrow(InternalServerErrorException);
      expect(() => svc.encryptCredentials({ apiKey: 'secret' })).toThrow(InternalServerErrorException);
      expect(svc.validateEncryptionConfiguration().isValid).toBe(false);
    });

    it('2. Empty or whitespace-only TAX_PROVIDER_ENCRYPTION_KEY must fail closed', () => {
      const svc = new TaxProviderService(prismaMock);

      process.env.TAX_PROVIDER_ENCRYPTION_KEY = '';
      expect(() => svc.resolveValidatedEncryptionKey()).toThrow(InternalServerErrorException);

      process.env.TAX_PROVIDER_ENCRYPTION_KEY = '     ';
      expect(() => svc.resolveValidatedEncryptionKey()).toThrow(InternalServerErrorException);
    });

    it('3. Invalid hex or malformed base64 encoding must fail closed without leaking key text', () => {
      const svc = new TaxProviderService(prismaMock);

      // Odd-length hex
      process.env.TAX_PROVIDER_ENCRYPTION_KEY = 'a'.repeat(63);
      expect(() => svc.resolveValidatedEncryptionKey()).toThrow(InternalServerErrorException);

      // Invalid characters
      const badSecret = 'not-a-valid-key-!@#$%^&*()_+-=';
      process.env.TAX_PROVIDER_ENCRYPTION_KEY = badSecret;
      try {
        svc.resolveValidatedEncryptionKey();
        fail('Expected InternalServerErrorException');
      } catch (err: any) {
        expect(err).toBeInstanceOf(InternalServerErrorException);
        expect(err.message).not.toContain(badSecret);
      }

      // Non-canonical base64
      process.env.TAX_PROVIDER_ENCRYPTION_KEY = 'AAAA====';
      expect(() => svc.resolveValidatedEncryptionKey()).toThrow(InternalServerErrorException);
    });

    it('4. Key shorter than 32 bytes (hex & base64) must be rejected', () => {
      const svc = new TaxProviderService(prismaMock);

      // 16-byte hex (32 chars)
      process.env.TAX_PROVIDER_ENCRYPTION_KEY = crypto.randomBytes(16).toString('hex');
      expect(() => svc.resolveValidatedEncryptionKey()).toThrow(InternalServerErrorException);

      // 16-byte base64
      process.env.TAX_PROVIDER_ENCRYPTION_KEY = crypto.randomBytes(16).toString('base64');
      expect(() => svc.resolveValidatedEncryptionKey()).toThrow(InternalServerErrorException);
    });

    it('5. Key longer than 32 bytes (hex & base64) must be rejected', () => {
      const svc = new TaxProviderService(prismaMock);

      // 48-byte hex (96 chars)
      process.env.TAX_PROVIDER_ENCRYPTION_KEY = crypto.randomBytes(48).toString('hex');
      expect(() => svc.resolveValidatedEncryptionKey()).toThrow(InternalServerErrorException);

      // 48-byte base64
      process.env.TAX_PROVIDER_ENCRYPTION_KEY = crypto.randomBytes(48).toString('base64');
      expect(() => svc.resolveValidatedEncryptionKey()).toThrow(InternalServerErrorException);
    });

    it('6. Valid 32-byte key (64-char hex AND 44-char base64) must be accepted', () => {
      const svc = new TaxProviderService(prismaMock);

      process.env.TAX_PROVIDER_ENCRYPTION_KEY = validHexKeyA;
      expect(svc.resolveValidatedEncryptionKey().length).toBe(32);
      expect(svc.validateEncryptionConfiguration().isValid).toBe(true);

      process.env.TAX_PROVIDER_ENCRYPTION_KEY = validBase64Key;
      expect(svc.resolveValidatedEncryptionKey().length).toBe(32);
      expect(svc.validateEncryptionConfiguration().isValid).toBe(true);
    });

    it('7. JWT_SECRET present while TAX_PROVIDER_ENCRYPTION_KEY absent MUST NEVER fall back to JWT_SECRET', () => {
      delete process.env.TAX_PROVIDER_ENCRYPTION_KEY;
      process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
      const svc = new TaxProviderService(prismaMock);

      expect(() => svc.resolveValidatedEncryptionKey()).toThrow(InternalServerErrorException);
      expect(() => svc.encryptCredentials({ apiKey: 'test' })).toThrow(InternalServerErrorException);
    });

    it('8. No fallback to hardcoded development key even when NODE_ENV=development', () => {
      delete process.env.TAX_PROVIDER_ENCRYPTION_KEY;
      delete process.env.JWT_SECRET;
      process.env.NODE_ENV = 'development';
      const svc = new TaxProviderService(prismaMock);

      expect(() => svc.encryptCredentials({ apiKey: 'dev_secret' })).toThrow(InternalServerErrorException);
    });
  });

  describe('AES-256-GCM Roundtrip, Tampering, Wrong-Key & Key-Rotation Safety', () => {
    it('9. Successful encryption/decryption roundtrip using 32-byte hex and base64 keys', () => {
      const svc = new TaxProviderService(prismaMock);
      const payload = { apiKey: 'provider_sandbox_token_001', accountId: 'acct_staging_711a' };

      // Hex key roundtrip
      process.env.TAX_PROVIDER_ENCRYPTION_KEY = validHexKeyA;
      const encHex = svc.encryptCredentials(payload);
      expect(encHex.encrypted).not.toContain('provider_sandbox_token_001');
      expect(encHex.iv).toHaveLength(24); // 12-byte GCM IV
      expect(svc.decryptCredentials(encHex.encrypted, encHex.iv)).toEqual(payload);

      // Base64 key roundtrip
      process.env.TAX_PROVIDER_ENCRYPTION_KEY = validBase64Key;
      const encB64 = svc.encryptCredentials(payload);
      expect(svc.decryptCredentials(encB64.encrypted, encB64.iv)).toEqual(payload);
    });

    it('10. Authentication-tag tampering must be rejected', () => {
      process.env.TAX_PROVIDER_ENCRYPTION_KEY = validHexKeyA;
      const svc = new TaxProviderService(prismaMock);
      const { encrypted, iv } = svc.encryptCredentials({ apiKey: 'secret_val' });

      const [cipherHex, authTagHex] = encrypted.split(':');
      const flippedChar = authTagHex[0] === '0' ? '1' : '0';
      const tamperedTag = flippedChar + authTagHex.slice(1);

      expect(() => svc.decryptCredentials(`${cipherHex}:${tamperedTag}`, iv)).toThrow(
        InternalServerErrorException,
      );
    });

    it('11. Ciphertext modification must be rejected', () => {
      process.env.TAX_PROVIDER_ENCRYPTION_KEY = validHexKeyA;
      const svc = new TaxProviderService(prismaMock);
      const { encrypted, iv } = svc.encryptCredentials({ apiKey: 'secret_val' });

      const [cipherHex, authTagHex] = encrypted.split(':');
      const flippedChar = cipherHex[0] === 'a' ? 'b' : 'a';
      const tamperedCipher = flippedChar + cipherHex.slice(1);

      expect(() => svc.decryptCredentials(`${tamperedCipher}:${authTagHex}`, iv)).toThrow(
        InternalServerErrorException,
      );
    });

    it('12. Wrong-key decryption must fail cleanly without exposing key material', () => {
      process.env.TAX_PROVIDER_ENCRYPTION_KEY = validHexKeyA;
      const svc = new TaxProviderService(prismaMock);
      const { encrypted, iv } = svc.encryptCredentials({ apiKey: 'secret_val' });

      process.env.TAX_PROVIDER_ENCRYPTION_KEY = validHexKeyB;
      try {
        svc.decryptCredentials(encrypted, iv);
        fail('Expected InternalServerErrorException on wrong-key decryption');
      } catch (err: any) {
        expect(err).toBeInstanceOf(InternalServerErrorException);
        expect(err.message).not.toContain(validHexKeyA);
        expect(err.message).not.toContain(validHexKeyB);
      }
    });

    it('13. Key rotation compatibility: explicit decrypt-with-old -> re-encrypt-with-new preserves credentials without silent invalidation', () => {
      const svc = new TaxProviderService(prismaMock);
      const originalCreds = { apiKey: 'rotation_test_cred', region: 'eu-west-1' };

      // Encrypt with Key A
      process.env.TAX_PROVIDER_ENCRYPTION_KEY = validHexKeyA;
      const encWithA = svc.encryptCredentials(originalCreds);

      // Switching directly to Key B without explicit rotation fails safely (does not silently corrupt)
      process.env.TAX_PROVIDER_ENCRYPTION_KEY = validHexKeyB;
      expect(() => svc.decryptCredentials(encWithA.encrypted, encWithA.iv)).toThrow(
        InternalServerErrorException,
      );

      // Controlled rotation: decrypt with Key A, then re-encrypt with Key B
      process.env.TAX_PROVIDER_ENCRYPTION_KEY = validHexKeyA;
      const plaintext = svc.decryptCredentials(encWithA.encrypted, encWithA.iv);

      process.env.TAX_PROVIDER_ENCRYPTION_KEY = validHexKeyB;
      const encWithB = svc.encryptCredentials(plaintext);

      expect(svc.decryptCredentials(encWithB.encrypted, encWithB.iv)).toEqual(originalCreds);
    });
  });
});

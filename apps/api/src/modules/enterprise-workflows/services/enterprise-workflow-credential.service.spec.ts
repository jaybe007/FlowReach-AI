import { InternalServerErrorException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { EnterpriseWorkflowCredentialService } from './enterprise-workflow-credential.service';

describe('EnterpriseWorkflowCredentialService', () => {
  let service: EnterpriseWorkflowCredentialService;
  const origKey = process.env.WORKFLOW_CREDENTIAL_KEY;
  const validHexKey = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

  beforeEach(async () => {
    process.env.WORKFLOW_CREDENTIAL_KEY = validHexKey;
    const module: TestingModule = await Test.createTestingModule({
      providers: [EnterpriseWorkflowCredentialService],
    }).compile();

    service = module.get<EnterpriseWorkflowCredentialService>(EnterpriseWorkflowCredentialService);
  });

  afterEach(() => {
    if (origKey === undefined) delete process.env.WORKFLOW_CREDENTIAL_KEY;
    else process.env.WORKFLOW_CREDENTIAL_KEY = origKey;
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('encrypts and decrypts credentials with authentication tag', () => {
    const credentials = { apiKey: 'live_sec_12345', webhookSecret: 'whsec_999' };
    const encrypted = service.encryptCredentials(credentials);

    expect(encrypted.encryptedCredentials).toBeDefined();
    expect(encrypted.iv).toBeDefined();

    const decrypted = service.decryptCredentials(encrypted.encryptedCredentials, encrypted.iv);
    expect(decrypted).toEqual(credentials);
  });

  it('masks sensitive keys recursively', () => {
    const input = {
      username: 'admin@company.com',
      password: 'mypassword123',
      apiKey: 'key_1234567890',
      nested: {
        token: 'short',
      },
      nonSecret: 'unaffected',
    };

    const masked = service.maskSensitiveData(input);
    expect(masked.username).toBe('admin@company.com');
    expect(masked.password).toContain('(REDACTED)');
    expect(masked.apiKey).toContain('(REDACTED)');
    expect(masked.nested.token).toBe('********');
    expect(masked.nonSecret).toBe('unaffected');
  });

  it('identifies token expiration accurately', () => {
    const past = new Date(Date.now() - 10000).toISOString();
    const future = new Date(Date.now() + 100000).toISOString();

    expect(service.isTokenExpired(past)).toBe(true);
    expect(service.isTokenExpired(future)).toBe(false);
  });

  it('fails closed when WORKFLOW_CREDENTIAL_KEY is missing even if JWT_SECRET is set', () => {
    const prevJwt = process.env.JWT_SECRET;
    delete process.env.WORKFLOW_CREDENTIAL_KEY;
    process.env.JWT_SECRET = 'should-never-fallback-to-jwt-secret';
    try {
      expect(() => service.encryptCredentials({ apiKey: 'x' })).toThrow(
        InternalServerErrorException,
      );
    } finally {
      if (prevJwt === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = prevJwt;
    }
  });
});

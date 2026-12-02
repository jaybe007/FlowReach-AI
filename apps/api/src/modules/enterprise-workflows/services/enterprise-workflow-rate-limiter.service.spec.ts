import { Test, TestingModule } from '@nestjs/testing';
import { EnterpriseWorkflowRateLimiterService } from './enterprise-workflow-rate-limiter.service';

describe('EnterpriseWorkflowRateLimiterService', () => {
  let service: EnterpriseWorkflowRateLimiterService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [EnterpriseWorkflowRateLimiterService],
    }).compile();

    service = module.get<EnterpriseWorkflowRateLimiterService>(EnterpriseWorkflowRateLimiterService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('allows requests within capacity and tracks remaining tokens', () => {
    const key = 'test_rate_bucket_unit';
    const res1 = service.checkLimit(key, 10, 60);
    expect(res1.allowed).toBe(true);
    expect(res1.remaining).toBe(9);

    const res2 = service.checkLimit(key, 10, 60);
    expect(res2.allowed).toBe(true);
    expect(res2.remaining).toBe(8);
  });

  it('blocks requests once token bucket is exhausted and returns retryAfterSeconds', () => {
    const key = 'test_rate_exhausted_unit';
    for (let i = 0; i < 3; i++) {
      service.checkLimit(key, 3, 60);
    }

    const blocked = service.checkLimit(key, 3, 60);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it('resets limits on demand', () => {
    const key = 'test_reset_unit';
    service.checkLimit(key, 1, 60);
    service.resetLimit(key);

    const check = service.checkLimit(key, 1, 60);
    expect(check.allowed).toBe(true);
  });
});

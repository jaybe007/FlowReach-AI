// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW RATE LIMITER SERVICE
// In-Memory Sliding Window / Token Bucket Rate Limiting for Connectors & Adapters
// ==============================================================================

import { Injectable, Logger } from '@nestjs/common';

interface RateLimitBucket {
  tokens: number;
  lastRefillTime: number;
}

@Injectable()
export class EnterpriseWorkflowRateLimiterService {
  private readonly logger = new Logger(EnterpriseWorkflowRateLimiterService.name);
  private readonly buckets = new Map<string, RateLimitBucket>();

  /**
   * Evaluates if a request is permitted under rate limit constraints.
   *
   * @param key Unique rate limiting key (e.g. `tenant:org_123:adapter:crm:action:create_lead`)
   * @param maxPoints Maximum tokens allowed in bucket
   * @param windowSeconds Refill window duration in seconds
   * @returns Assessment object with allowed status, remaining tokens, and retry-after delay
   */
  public checkLimit(
    key: string,
    maxPoints: number = 60,
    windowSeconds: number = 60,
  ): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
    const now = Date.now();
    let bucket = this.buckets.get(key);

    if (!bucket) {
      bucket = { tokens: maxPoints, lastRefillTime: now };
      this.buckets.set(key, bucket);
    } else {
      // Calculate refilled tokens based on elapsed time
      const elapsedMs = now - bucket.lastRefillTime;
      const refillRate = maxPoints / (windowSeconds * 1000);
      const tokensToAdd = elapsedMs * refillRate;

      bucket.tokens = Math.min(maxPoints, bucket.tokens + tokensToAdd);
      bucket.lastRefillTime = now;
    }

    if (bucket.tokens >= 1) {
      bucket.tokens -= 1;
      return {
        allowed: true,
        remaining: Math.floor(bucket.tokens),
        retryAfterSeconds: 0,
      };
    }

    // Rate limit exceeded
    const missingTokens = 1 - bucket.tokens;
    const refillRate = maxPoints / (windowSeconds * 1000);
    const retryAfterSeconds = Math.ceil((missingTokens / refillRate) / 1000);

    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, retryAfterSeconds),
    };
  }

  /**
   * Resets rate limiting bucket for a specific key (e.g. in test suites).
   */
  public resetLimit(key: string): void {
    this.buckets.delete(key);
  }

  /**
   * Clears all buckets (cleanup).
   */
  public clearAll(): void {
    this.buckets.clear();
  }
}

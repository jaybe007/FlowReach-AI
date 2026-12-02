import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';
import { WORKFLOW_EXECUTION_STATUS, ILeaseAcquisitionResult } from '@flowreach/shared';
import * as crypto from 'crypto';

interface MemoryLockEntry {
  token: string;
  workerId: string;
  fencingToken: number;
  expiresAt: number;
}

@Injectable()
export class EnterpriseWorkflowLockManagerService {
  private readonly logger = new Logger(EnterpriseWorkflowLockManagerService.name);
  private readonly memoryLocks = new Map<string, MemoryLockEntry>();
  private globalFencingCounter = 1;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Acquires an exclusive execution lock for a workflow instance.
   * Backward-compatible with Stage 5/6 execution engine callers.
   *
   * @param executionId The execution UUID to lock
   * @param ttlSeconds Lock time-to-live in seconds (default 30s)
   * @param workerId Optional worker ID acquiring the lock
   * @returns Generated lock token string if acquired; null if already locked
   */
  public async acquireLock(
    executionId: string,
    ttlSeconds = 30,
    workerId = 'default-worker',
  ): Promise<string | null> {
    const lockKey = `wf:lock:${executionId}`;
    const result = await this.acquireLease(lockKey, workerId, ttlSeconds * 1000, executionId);
    return result.acquired ? result.token! : null;
  }

  /**
   * Acquires a distributed lease with a monotonic fencing token.
   * Backed by database (Model 302) with memory lock fallback.
   */
  public async acquireLease(
    lockKey: string,
    workerId: string,
    leaseDurationMs = 30000,
    executionId?: string,
  ): Promise<ILeaseAcquisitionResult> {
    const now = Date.now();
    const expiresAt = new Date(now + leaseDurationMs);

    // 1. Try DB Lease if table exists in Prisma
    if (this.prisma && this.prisma.enterpriseWorkflowExecutionLease) {
      try {
        const existing = await this.prisma.enterpriseWorkflowExecutionLease.findUnique({
          where: { lockKey },
        });

        if (existing) {
          if (existing.expiresAt.getTime() > now) {
            this.logger.debug(
              `Lease collision on "${lockKey}": held by "${existing.workerId}" until ${existing.expiresAt.toISOString()}`,
            );
            return {
              acquired: false,
              currentHolderWorkerId: existing.workerId,
              expiresAt: existing.expiresAt,
            };
          }

          // Lock expired: take over with incremented fencing token
          const token = crypto.randomUUID();
          const nextFencingToken = BigInt(Number(existing.fencingToken) + 1);

          const updated = await this.prisma.enterpriseWorkflowExecutionLease.update({
            where: { lockKey },
            data: {
              workerId,
              token,
              fencingToken: nextFencingToken,
              leaseDurationMs,
              acquiredAt: new Date(now),
              expiresAt,
              renewCount: { increment: 1 },
              executionId: executionId || existing.executionId,
            },
          });

          this.memoryLocks.set(lockKey, {
            token,
            workerId,
            fencingToken: Number(nextFencingToken),
            expiresAt: expiresAt.getTime(),
          });

          return {
            acquired: true,
            token,
            fencingToken: Number(updated.fencingToken),
            expiresAt,
          };
        }

        // New lease creation
        const token = crypto.randomUUID();
        const initialFencingToken = BigInt(++this.globalFencingCounter);

        const created = await this.prisma.enterpriseWorkflowExecutionLease.create({
          data: {
            lockKey,
            workerId,
            token,
            fencingToken: initialFencingToken,
            leaseDurationMs,
            acquiredAt: new Date(now),
            expiresAt,
            executionId: executionId || null,
          },
        });

        this.memoryLocks.set(lockKey, {
          token,
          workerId,
          fencingToken: Number(initialFencingToken),
          expiresAt: expiresAt.getTime(),
        });

        return {
          acquired: true,
          token,
          fencingToken: Number(created.fencingToken),
          expiresAt,
        };
      } catch (dbErr: any) {
        this.logger.debug(`DB lease acquisition bypassed to memory fallback: ${dbErr.message}`);
      }
    }

    // 2. Memory Lock Fallback (Used in unit tests or when DB lease table is bypassed)
    const memExisting = this.memoryLocks.get(lockKey);
    if (memExisting && memExisting.expiresAt > now) {
      return {
        acquired: false,
        currentHolderWorkerId: memExisting.workerId,
        expiresAt: new Date(memExisting.expiresAt),
      };
    }

    const token = crypto.randomUUID();
    const fencingToken = ++this.globalFencingCounter;
    this.memoryLocks.set(lockKey, {
      token,
      workerId,
      fencingToken,
      expiresAt: expiresAt.getTime(),
    });

    return {
      acquired: true,
      token,
      fencingToken,
      expiresAt,
    };
  }

  /**
   * Renews an active lock heartbeat if the supplied token matches.
   */
  public async renewLock(executionId: string, lockToken: string, ttlSeconds = 30): Promise<boolean> {
    const lockKey = `wf:lock:${executionId}`;
    return this.renewLease(lockKey, lockToken, ttlSeconds * 1000);
  }

  /**
   * Renews an active lease.
   */
  public async renewLease(lockKey: string, token: string, leaseDurationMs = 30000): Promise<boolean> {
    const now = Date.now();
    const expiresAt = new Date(now + leaseDurationMs);

    // DB renewal
    if (this.prisma && this.prisma.enterpriseWorkflowExecutionLease) {
      try {
        const lease = await this.prisma.enterpriseWorkflowExecutionLease.findUnique({
          where: { lockKey },
        });

        if (lease && lease.token === token) {
          await this.prisma.enterpriseWorkflowExecutionLease.update({
            where: { lockKey },
            data: {
              expiresAt,
              renewCount: { increment: 1 },
            },
          });
          const mem = this.memoryLocks.get(lockKey);
          if (mem) mem.expiresAt = expiresAt.getTime();
          return true;
        }
      } catch {
        // Fallback to memory renewal
      }
    }

    // Memory renewal
    const memExisting = this.memoryLocks.get(lockKey);
    if (memExisting && memExisting.token === token) {
      memExisting.expiresAt = expiresAt.getTime();
      return true;
    }

    return false;
  }

  /**
   * Releases an execution lock safely. Validates token ownership before release.
   */
  public async releaseLock(executionId: string, lockToken: string): Promise<boolean> {
    const lockKey = `wf:lock:${executionId}`;
    return this.releaseLease(lockKey, lockToken);
  }

  /**
   * Releases a distributed lease.
   */
  public async releaseLease(lockKey: string, token: string): Promise<boolean> {
    // DB release
    if (this.prisma && this.prisma.enterpriseWorkflowExecutionLease) {
      try {
        const lease = await this.prisma.enterpriseWorkflowExecutionLease.findUnique({
          where: { lockKey },
        });

        if (lease) {
          if (lease.token === token) {
            await this.prisma.enterpriseWorkflowExecutionLease.delete({
              where: { lockKey },
            });
            this.memoryLocks.delete(lockKey);
            return true;
          }
          this.logger.warn(`Rejected lease release for ${lockKey}: token mismatch`);
          return false;
        }
      } catch {
        // Fallback to memory release
      }
    }

    // Memory release
    const memExisting = this.memoryLocks.get(lockKey);
    if (!memExisting) {
      return true; // Already released or expired
    }

    if (memExisting.token === token) {
      this.memoryLocks.delete(lockKey);
      return true;
    }

    this.logger.warn(`Rejected lock release for ${lockKey}: token mismatch`);
    return false;
  }

  /**
   * Validates whether a worker's fencing token is still the latest active token.
   * Protects against stale workers making mutations after lease expiration or handover.
   */
  public async validateFencingToken(
    lockKey: string,
    expectedFencingToken: number | bigint | string,
  ): Promise<boolean> {
    if (this.prisma && this.prisma.enterpriseWorkflowExecutionLease) {
      try {
        const lease = await this.prisma.enterpriseWorkflowExecutionLease.findUnique({
          where: { lockKey },
        });
        if (!lease) return false;
        return BigInt(Number(lease.fencingToken)) === BigInt(Number(expectedFencingToken));
      } catch {
        // Fallback to memory
      }
    }

    const mem = this.memoryLocks.get(lockKey);
    if (!mem) return false;
    return mem.fencingToken === Number(expectedFencingToken);
  }

  /**
   * Checks whether an execution currently has an unexpired lock held.
   */
  public async isLocked(executionId: string): Promise<boolean> {
    const lockKey = `wf:lock:${executionId}`;
    const now = Date.now();

    if (this.prisma && this.prisma.enterpriseWorkflowExecutionLease) {
      try {
        const lease = await this.prisma.enterpriseWorkflowExecutionLease.findUnique({
          where: { lockKey },
        });
        if (lease && lease.expiresAt.getTime() > now) {
          return true;
        }
      } catch {
        // Fallback to memory
      }
    }

    const mem = this.memoryLocks.get(lockKey);
    if (!mem) return false;
    if (mem.expiresAt <= now) {
      this.memoryLocks.delete(lockKey);
      return false;
    }
    return true;
  }

  /**
   * Checks tenant concurrency quota (Model 294 EnterpriseWorkflowQuota.maxConcurrentRuns).
   * Prevents noisy-neighbor starvation across organisations.
   */
  public async checkTenantConcurrency(
    organisationId: string,
  ): Promise<{ allowed: boolean; activeRuns: number; limit: number }> {
    // 1. Get active runs for organisation
    const activeRuns = await this.prisma.enterpriseWorkflowExecution.count({
      where: {
        organisationId,
        status: {
          in: [
            WORKFLOW_EXECUTION_STATUS.QUEUED,
            WORKFLOW_EXECUTION_STATUS.RUNNING,
            WORKFLOW_EXECUTION_STATUS.WAITING,
          ],
        },
      },
    });

    // 2. Fetch tenant quota or use default ceiling
    let limit = 25;
    try {
      const quota = await this.prisma.enterpriseWorkflowQuota.findUnique({
        where: { organisationId },
      });
      if (quota) {
        limit = quota.maxConcurrentRuns;
      }
    } catch {
      limit = 25;
    }

    const allowed = activeRuns < limit;
    if (!allowed) {
      this.logger.warn(
        `Organisation "${organisationId}" reached concurrency ceiling: ${activeRuns}/${limit} active runs`,
      );
    }

    return { allowed, activeRuns, limit };
  }
}

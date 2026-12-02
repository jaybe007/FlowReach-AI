import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EnterpriseWorkflowApprovalService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-approval.service';
import { EnterpriseWorkflowApprovalTokenService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-approval-token.service';
import * as crypto from 'crypto';

describe('EnterpriseWorkflow Delegations & Secure Approval Tokens', () => {
  let approvalService: EnterpriseWorkflowApprovalService;
  let tokenService: EnterpriseWorkflowApprovalTokenService;

  const delegationsStore = new Map<string, any>();
  const tokensStore = new Map<string, any>();
  const requestsStore = new Map<string, any>();
  const auditsStore: any[] = [];

  const mockPrisma: any = {
    enterpriseWorkflowApprovalDelegation: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `dlg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, createdAt: new Date() };
        delegationsStore.set(id, record);
        return record;
      }),
      findFirst: jest.fn().mockImplementation(({ where }) => {
        return Array.from(delegationsStore.values()).find((d) => {
          if (where.organisationId && d.organisationId !== where.organisationId) return false;
          if (where.delegatorUserId && d.delegatorUserId !== where.delegatorUserId) return false;
          if (where.delegateeUserId && d.delegateeUserId !== where.delegateeUserId) return false;
          if (where.isActive !== undefined && d.isActive !== where.isActive) return false;
          if (where.endDate?.gte && new Date(d.endDate) < new Date(where.endDate.gte)) return false;
          return true;
        }) || null;
      }),
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(delegationsStore.values()).filter((d) => {
          if (where.organisationId && d.organisationId !== where.organisationId) return false;
          if (where.isActive !== undefined && d.isActive !== where.isActive) return false;
          return true;
        });
      }),
    },
    enterpriseWorkflowApprovalToken: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `tok_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, createdAt: new Date() };
        tokensStore.set(data.tokenHash, record);
        return record;
      }),
      findUnique: jest.fn().mockImplementation(({ where, include }) => {
        const tok = tokensStore.get(where.tokenHash);
        if (!tok) return null;
        const result = { ...tok };
        if (include?.request) {
          result.request = requestsStore.get(tok.requestId) || null;
        }
        return result;
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        for (const [hash, record] of tokensStore.entries()) {
          if (record.id === where.id) {
            const updated = { ...record, ...data };
            tokensStore.set(hash, updated);
            return updated;
          }
        }
        throw new NotFoundException();
      }),
      updateMany: jest.fn().mockImplementation(({ where, data }) => {
        let count = 0;
        for (const [hash, record] of tokensStore.entries()) {
          if (record.tokenHash === where.tokenHash) {
            tokensStore.set(hash, { ...record, ...data });
            count++;
          }
        }
        return { count };
      }),
    },
    enterpriseWorkflowApprovalAudit: {
      create: jest.fn().mockImplementation(({ data }) => {
        auditsStore.push(data);
        return data;
      }),
    },
  };

  beforeEach(() => {
    delegationsStore.clear();
    tokensStore.clear();
    requestsStore.clear();
    auditsStore.length = 0;

    // Seed mock request
    requestsStore.set('req_sec_001', {
      id: 'req_sec_001',
      organisationId: 'org_test',
      approvalTitle: 'Executive Capital Expenditure Approval',
      status: 'pending',
    });

    approvalService = new EnterpriseWorkflowApprovalService(mockPrisma);
    tokenService = new EnterpriseWorkflowApprovalTokenService(mockPrisma);
  });

  it('1. should create an approval delegation with valid temporal bounds', async () => {
    const delegation = await approvalService.createDelegation('org_test', 'usr_director', {
      delegateeUserId: 'usr_deputy',
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 14 * 86400000).toISOString(),
      scope: 'ALL',
      reason: 'Scheduled vacation coverage',
    });

    expect(delegation.id).toBeDefined();
    expect(delegation.delegatorUserId).toBe('usr_director');
    expect(delegation.delegateeUserId).toBe('usr_deputy');
    expect(delegation.isActive).toBe(true);
  });

  it('2. should reject delegation when end date is before start date', async () => {
    await expect(
      approvalService.createDelegation('org_test', 'usr_director', {
        delegateeUserId: 'usr_deputy',
        startDate: new Date(Date.now() + 86400000).toISOString(),
        endDate: new Date().toISOString(), // In the past
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('3. should reject self-delegation attempts', async () => {
    await expect(
      approvalService.createDelegation('org_test', 'usr_director', {
        delegateeUserId: 'usr_director',
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 86400000).toISOString(),
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('4. should prevent circular delegation when reverse delegation is active', async () => {
    // 1. User A delegates to User B
    await approvalService.createDelegation('org_test', 'usr_alice', {
      delegateeUserId: 'usr_bob',
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 86400000).toISOString(),
    });

    // 2. User B attempts to delegate back to User A -> Blocked!
    await expect(
      approvalService.createDelegation('org_test', 'usr_bob', {
        delegateeUserId: 'usr_alice',
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 86400000).toISOString(),
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('5. should generate cryptographically secure approval token with hashed storage', async () => {
    const result = await tokenService.generateToken('org_test', 'req_sec_001', {
      userId: 'usr_cfo',
      action: 'APPROVE',
      expiresInMinutes: 60,
    });

    expect(result.rawToken).toHaveLength(64); // 32 bytes hex = 64 characters
    expect(result.tokenHash).toBeDefined();

    // Verify token stored in DB is hashed, not raw token
    const stored = tokensStore.get(result.tokenHash);
    expect(stored).toBeDefined();
    expect(stored.tokenHash).not.toEqual(result.rawToken);
    expect(stored.isUsed).toBe(false);
  });

  it('6. should successfully consume a valid approval token (single-use)', async () => {
    const { rawToken } = await tokenService.generateToken('org_test', 'req_sec_001', {
      userId: 'usr_cfo',
      action: 'APPROVE',
    });

    const consumed = await tokenService.consumeToken(rawToken);
    expect(consumed.requestId).toBe('req_sec_001');
    expect(consumed.userId).toBe('usr_cfo');

    const updated = tokensStore.get(consumed.tokenHash);
    expect(updated.isUsed).toBe(true);
    expect(updated.usedAt).toBeDefined();
  });

  it('7. should enforce token replay protection on second consumption attempt', async () => {
    const { rawToken } = await tokenService.generateToken('org_test', 'req_sec_001', {
      userId: 'usr_cfo',
      action: 'APPROVE',
    });

    // First use succeeds
    await tokenService.consumeToken(rawToken);

    // Second use throws BadRequestException (replay detected)
    await expect(tokenService.consumeToken(rawToken)).rejects.toThrow(BadRequestException);
  });

  it('8. should reject expired approval tokens', async () => {
    const { rawToken, tokenHash } = await tokenService.generateToken('org_test', 'req_sec_001', {
      userId: 'usr_cfo',
      action: 'APPROVE',
      expiresInMinutes: -10, // Expired 10 minutes ago
    });

    // Manually force past expiry date in store
    const stored = tokensStore.get(tokenHash);
    stored.expiresAt = new Date(Date.now() - 60000);
    tokensStore.set(tokenHash, stored);

    await expect(tokenService.consumeToken(rawToken)).rejects.toThrow(BadRequestException);
  });
});

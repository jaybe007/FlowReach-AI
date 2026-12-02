// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 14: FINANCIAL & SECURITY COMPLIANCE AUDIT SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Injectable, NotFoundException } from '@nestjs/common';
import * as crypto from 'crypto';
import {
  ComplianceAuditOverview,
  ComplianceAuditScope,
  ComplianceFindingDomain,
  ComplianceFindingSeverity,
  ComplianceRunStatus,
  CryptoKeyPostureItem,
  MANDATORY_ENCRYPTION_KEY_SPECS,
  PLATFORM_ONLY_PERMISSION_PREFIXES,
  RoleCode,
  SYSTEM_ROLE_DEFINITIONS,
} from '@flowreach/shared';
import { inspectKeyConfiguration } from '../../../common/crypto/encryption-key.util';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  ExecuteComplianceAuditDto,
  UpdateFindingStatusDto,
} from '../dto/compliance-audit.dto';

interface PendingFinding {
  findingCode: string;
  domain: ComplianceFindingDomain;
  severity: ComplianceFindingSeverity;
  title: string;
  description: string;
  remediationGuidance: string;
}

@Injectable()
export class FinancialComplianceAuditService {
  constructor(private readonly prisma: PrismaService) {}

  getCryptoKeyPosture(): CryptoKeyPostureItem[] {
    return MANDATORY_ENCRYPTION_KEY_SPECS.map((spec) => {
      const rawValue =
        spec.envVarName === 'CONNECTOR_ENCRYPTION_KEY'
          ? process.env.CONNECTOR_ENCRYPTION_KEY || process.env.ENCRYPTION_KEY
          : process.env[spec.envVarName];

      const probed = inspectKeyConfiguration(spec.envVarName, rawValue);
      const status = probed.isValid
        ? 'READY'
        : probed.isConfigured
          ? 'INVALID_KEY'
          : 'MISSING_KEY';

      return {
        serviceName: spec.serviceName,
        envVarName: spec.envVarName,
        isConfigured: probed.isConfigured,
        isValid: probed.isValid,
        failClosedEnforced: true,
        status,
        reason: probed.reason,
      };
    });
  }

  auditRbacLeastPrivilege() {
    const violations: Array<{ roleCode: string; permission: string }> = [];

    for (const [roleCode, def] of Object.entries(SYSTEM_ROLE_DEFINITIONS)) {
      if (roleCode === RoleCode.SUPER_ADMIN) continue;
      for (const perm of def.permissions) {
        if (PLATFORM_ONLY_PERMISSION_PREFIXES.some((prefix) => String(perm).startsWith(prefix))) {
          violations.push({ roleCode, permission: String(perm) });
        }
      }
    }

    return {
      isClean: violations.length === 0,
      rolesInspected: Object.keys(SYSTEM_ROLE_DEFINITIONS).length,
      violations,
    };
  }

  async executeAuditRun(dto: ExecuteComplianceAuditDto, actorUserId: string) {
    const scope: ComplianceAuditScope = dto.scope || 'FULL_COMMERCIAL';
    const findings: PendingFinding[] = [];
    let checksTotal = 0;
    let checksPassed = 0;
    let checksWarned = 0;
    let checksFailed = 0;

    // Check 1: Double-entry FinancialLedgerEntry zero-imbalance check
    if (scope === 'FULL_COMMERCIAL' || scope === 'LEDGER') {
      checksTotal += 1;
      const entries = await this.prisma.financialLedgerEntry.findMany({
        select: { currency: true, entryType: true, amountMinorUnits: true },
        take: 10000,
      });
      const perCur = new Map<string, { debit: bigint; credit: bigint }>();
      for (const e of entries || []) {
        const cur = (e.currency || 'USD').toUpperCase();
        const agg = perCur.get(cur) || { debit: BigInt(0), credit: BigInt(0) };
        const amt = BigInt(e.amountMinorUnits || 0);
        if (e.entryType === 'DEBIT') agg.debit += amt;
        else if (e.entryType === 'CREDIT') agg.credit += amt;
        perCur.set(cur, agg);
      }

      const imbalanced: string[] = [];
      for (const [cur, totals] of perCur.entries()) {
        if (totals.debit !== totals.credit) {
          imbalanced.push(`${cur}: debits=${totals.debit}, credits=${totals.credit}`);
        }
      }

      if (imbalanced.length > 0) {
        checksFailed += 1;
        findings.push({
          findingCode: 'LEDGER_DOUBLE_ENTRY_IMBALANCE',
          domain: 'LEDGER',
          severity: 'CRITICAL',
          title: 'General Ledger Double-Entry Imbalance Detected',
          description: `Currency totals out of balance: ${imbalanced.join('; ')}.`,
          remediationGuidance:
            'Inspect unbalanced journal batches in /admin/revenue-intelligence and post correcting double-entry reversals.',
        });
      } else {
        checksPassed += 1;
      }

      // Check 2: Immutable invoice snapshot completeness
      checksTotal += 1;
      const missingSnapshotInvoices = await this.prisma.saasInvoice.findMany({
        where: {
          status: { in: ['issued', 'ISSUED', 'paid', 'PAID'] },
          snapshotHash: null,
        },
        select: { id: true, invoiceNumber: true },
        take: 100,
      });

      if (missingSnapshotInvoices.length > 0) {
        checksFailed += 1;
        findings.push({
          findingCode: 'INVOICE_MISSING_IMMUTABLE_HASH',
          domain: 'INVOICING',
          severity: 'HIGH',
          title: 'Finalized Invoices Missing Cryptographic Snapshot Hash',
          description: `${missingSnapshotInvoices.length} issued/paid invoice(s) lack an immutable snapshotHash.`,
          remediationGuidance:
            'Ensure all finalized invoices freeze immutable snapshots prior to ISSUED/PAID transition.',
        });
      } else {
        checksPassed += 1;
      }
    }

    // Check 3: Four-eyes Maker-Checker segregation of duties
    if (scope === 'FULL_COMMERCIAL' || scope === 'RBAC_GOVERNANCE') {
      checksTotal += 1;
      const reviewed = await this.prisma.makerCheckerApproval.findMany({
        where: { reviewedByUserId: { not: null } },
        select: { referenceCode: true, requestedByUserId: true, reviewedByUserId: true },
        take: 2000,
      });
      const selfApproved = (reviewed || []).filter(
        (r) => r.requestedByUserId && r.requestedByUserId === r.reviewedByUserId,
      );

      if (selfApproved.length > 0) {
        checksFailed += 1;
        findings.push({
          findingCode: 'MAKER_CHECKER_SELF_APPROVAL_VIOLATION',
          domain: 'MAKER_CHECKER',
          severity: 'CRITICAL',
          title: 'Four-Eyes Maker-Checker Separation Violation Detected',
          description: `Requests self-reviewed by requester: ${selfApproved
            .map((s) => s.referenceCode)
            .join(', ')}.`,
          remediationGuidance:
            'Revoke and re-authorize affected approvals via two distinct SUPER_ADMIN officers.',
        });
      } else {
        checksPassed += 1;
      }

      // Check 4: RBAC Least-Privilege boundary verification
      checksTotal += 1;
      const rbacCheck = this.auditRbacLeastPrivilege();
      if (!rbacCheck.isClean) {
        checksFailed += 1;
        findings.push({
          findingCode: 'RBAC_PRIVILEGE_ESCALATION',
          domain: 'RBAC',
          severity: 'CRITICAL',
          title: 'Platform-Only Permission Assigned to Tenant Role',
          description: `Violations: ${JSON.stringify(rbacCheck.violations)}.`,
          remediationGuidance:
            'Remove platform-only permission codes from all non-SUPER_ADMIN system roles immediately.',
        });
      } else {
        checksPassed += 1;
      }
    }

    // Check 5: Fail-Closed 6-Service Cryptographic Key Readiness
    if (scope === 'FULL_COMMERCIAL' || scope === 'CRYPTO_SECURITY') {
      checksTotal += 1;
      const posture = this.getCryptoKeyPosture();
      const invalidKeys = posture.filter((p) => p.status === 'INVALID_KEY');
      const missingKeys = posture.filter((p) => p.status === 'MISSING_KEY');

      if (invalidKeys.length > 0) {
        checksFailed += 1;
        for (const item of invalidKeys) {
          findings.push({
            findingCode: `CRYPTO_KEY_INVALID_${item.envVarName}`,
            domain: 'CRYPTO',
            severity: 'HIGH',
            title: `Malformed 32-Byte Encryption Key (${item.serviceName})`,
            description: item.reason || `${item.envVarName} failed 32-byte key validation.`,
            remediationGuidance: `Replace ${item.envVarName} with a valid 64-character hex or 44-character canonical base64 32-byte key.`,
          });
        }
      } else if (missingKeys.length > 0) {
        checksWarned += 1;
        for (const item of missingKeys) {
          findings.push({
            findingCode: `CRYPTO_KEY_UNCONFIGURED_${item.envVarName}`,
            domain: 'CRYPTO',
            severity: 'MEDIUM',
            title: `Fail-Closed Encryption Key Not Configured (${item.serviceName})`,
            description: `${item.envVarName} is currently unset; service fails closed when invoked.`,
            remediationGuidance: `Provision a dedicated 32-byte ${item.envVarName} in Secrets Manager / runtime environment before enabling live workloads.`,
          });
        }
      } else {
        checksPassed += 1;
      }
    }

    const status: ComplianceRunStatus =
      checksFailed > 0 ? 'FAILED' : checksWarned > 0 ? 'WARNING' : 'PASSED';

    const dateCompact = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const runCode = `AUD-${dateCompact}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    return this.prisma.$transaction(async (tx) => {
      const run = await tx.financialIntegrityCheckRun.create({
        data: {
          runCode,
          scope,
          status,
          checksTotal,
          checksPassed,
          checksWarned,
          checksFailed,
          triggeredByUserId: actorUserId,
          summaryJson: { scope, checksTotal, checksPassed, checksWarned, checksFailed },
        },
      });

      const createdFindings = [];
      for (const f of findings) {
        const rec = await tx.complianceAuditFinding.create({
          data: {
            runId: run.id,
            findingCode: f.findingCode,
            domain: f.domain,
            severity: f.severity,
            status: 'OPEN',
            title: f.title,
            description: f.description,
            remediationGuidance: f.remediationGuidance,
          },
        });
        createdFindings.push(rec);
      }

      return {
        ...run,
        findings: createdFindings,
      };
    });
  }

  async getOverview(): Promise<ComplianceAuditOverview> {
    const [latestRun, openCriticalCount, openHighCount, openTotalCount, resolvedCount] =
      await Promise.all([
        this.prisma.financialIntegrityCheckRun.findFirst({
          orderBy: { executedAt: 'desc' },
          select: { runCode: true, status: true },
        }),
        this.prisma.complianceAuditFinding.count({
          where: { status: { in: ['OPEN', 'ACKNOWLEDGED'] }, severity: 'CRITICAL' },
        }),
        this.prisma.complianceAuditFinding.count({
          where: { status: { in: ['OPEN', 'ACKNOWLEDGED'] }, severity: 'HIGH' },
        }),
        this.prisma.complianceAuditFinding.count({
          where: { status: { in: ['OPEN', 'ACKNOWLEDGED'] } },
        }),
        this.prisma.complianceAuditFinding.count({
          where: { status: 'RESOLVED' },
        }),
      ]);

    const posture = this.getCryptoKeyPosture();
    const rbac = this.auditRbacLeastPrivilege();

    return {
      latestRunCode: latestRun?.runCode || null,
      latestRunStatus: (latestRun?.status as ComplianceRunStatus) || null,
      openCriticalCount,
      openHighCount,
      openTotalCount,
      resolvedCount,
      failClosedCryptoServicesCount: posture.filter((p) => p.failClosedEnforced).length,
      totalCryptoServicesCount: posture.length,
      rbacLeastPrivilegeVerified: rbac.isClean,
      calculatedAt: new Date().toISOString(),
    };
  }

  async listRuns(limit = 30) {
    const take = Math.min(Math.max(Number(limit) || 30, 1), 100);
    return this.prisma.financialIntegrityCheckRun.findMany({
      orderBy: { executedAt: 'desc' },
      take,
      include: { _count: { select: { findings: true } } },
    });
  }

  async listFindings(filters?: { status?: string; severity?: string; domain?: string; limit?: number }) {
    const where: any = {};
    if (filters?.status && filters.status !== 'ALL') where.status = filters.status;
    if (filters?.severity && filters.severity !== 'ALL') where.severity = filters.severity;
    if (filters?.domain && filters.domain !== 'ALL') where.domain = filters.domain;

    const take = Math.min(Math.max(Number(filters?.limit) || 100, 1), 250);
    return this.prisma.complianceAuditFinding.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take,
      include: {
        run: { select: { runCode: true, executedAt: true } },
      },
    });
  }

  async updateFindingStatus(
    findingId: string,
    dto: UpdateFindingStatusDto,
    actorUserId: string,
  ) {
    const existing = await this.prisma.complianceAuditFinding.findUnique({
      where: { id: findingId },
    });
    if (!existing) {
      throw new NotFoundException(`Compliance finding '${findingId}' not found.`);
    }

    const resolvedNow = dto.status === 'RESOLVED';
    return this.prisma.complianceAuditFinding.update({
      where: { id: findingId },
      data: {
        status: dto.status,
        resolvedByUserId: resolvedNow ? actorUserId : existing.resolvedByUserId,
        resolvedAt: resolvedNow ? existing.resolvedAt || new Date() : existing.resolvedAt,
      },
    });
  }
}

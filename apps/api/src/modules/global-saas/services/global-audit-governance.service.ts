import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import * as crypto from 'crypto';

@Injectable()
export class GlobalAuditGovernanceService {
  private readonly logger = new Logger(GlobalAuditGovernanceService.name);
  private readonly auditSecret = process.env.AUDIT_HMAC_SECRET || 'fr_audit_master_secret_2026';

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Log an immutable, tamper-evident audit event
   */
  async logAuditEvent(data: {
    tenantId?: string;
    enterpriseGroupId?: string;
    userId?: string;
    actionCategory: 'ORGANISATION' | 'WHITE_LABEL' | 'RESELLER' | 'BILLING' | 'SECURITY' | 'PROVISIONING';
    actionType: string;
    resourceId?: string;
    payloadBefore?: any;
    payloadAfter?: any;
    ipAddress?: string;
    userAgent?: string;
  }) {
    const timestamp = new Date();
    const message = `${data.tenantId || ''}:${data.enterpriseGroupId || ''}:${data.userId || ''}:${data.actionCategory}:${data.actionType}:${data.resourceId || ''}:${timestamp.toISOString()}`;
    const signatureHash = crypto
      .createHmac('sha256', this.auditSecret)
      .update(message)
      .digest('hex');

    const record = await this.prisma.globalAuditRecord.create({
      data: {
        tenantId: data.tenantId,
        enterpriseGroupId: data.enterpriseGroupId,
        userId: data.userId,
        actionCategory: data.actionCategory,
        actionType: data.actionType,
        resourceId: data.resourceId,
        payloadBefore: data.payloadBefore || null,
        payloadAfter: data.payloadAfter || null,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        signatureHash,
        timestamp,
      },
    });

    this.logger.log(`Logged Global Audit Event [${data.actionCategory}] ${data.actionType} by User '${data.userId || 'system'}'`);
    return record;
  }

  /**
   * Query audit logs with multi-tenant filtering
   */
  async queryAuditLogs(filters: {
    tenantId?: string;
    enterpriseGroupId?: string;
    actionCategory?: string;
    limit?: number;
  }) {
    return this.prisma.globalAuditRecord.findMany({
      where: {
        tenantId: filters.tenantId,
        enterpriseGroupId: filters.enterpriseGroupId,
        actionCategory: filters.actionCategory as any,
      },
      orderBy: { timestamp: 'desc' },
      take: filters.limit || 50,
    });
  }

  /**
   * Verify cryptographic integrity of an audit record
   */
  async verifyAuditSignature(recordId: string): Promise<boolean> {
    const record = await this.prisma.globalAuditRecord.findUnique({
      where: { id: recordId },
    });
    if (!record) return false;

    const message = `${record.tenantId || ''}:${record.enterpriseGroupId || ''}:${record.userId || ''}:${record.actionCategory}:${record.actionType}:${record.resourceId || ''}:${record.timestamp.toISOString()}`;
    const expectedHash = crypto
      .createHmac('sha256', this.auditSecret)
      .update(message)
      .digest('hex');

    return crypto.timingSafeEqual(Buffer.from(record.signatureHash, 'hex'), Buffer.from(expectedHash, 'hex'));
  }
}

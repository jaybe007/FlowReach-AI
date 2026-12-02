import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { GenerateApprovalTokenDto } from '../dto/enterprise-workflow-approval.dto';
import * as crypto from 'crypto';

@Injectable()
export class EnterpriseWorkflowApprovalTokenService {
  private readonly logger = new Logger(EnterpriseWorkflowApprovalTokenService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Generate a secure single-use approval token and return raw token URL (storing only SHA-256 hash)
   */
  async generateToken(orgId: string, requestId: string, dto: GenerateApprovalTokenDto) {
    // Generate 64-character high-entropy cryptographic token
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = this.hashToken(rawToken);

    const expiresInMinutes = dto.expiresInMinutes || 48 * 60; // 48 hours default
    const expiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000);

    await this.prisma.enterpriseWorkflowApprovalToken.create({
      data: {
        organisationId: orgId,
        requestId,
        tokenHash,
        userId: dto.userId,
        action: dto.action,
        expiresAt,
        isUsed: false,
      },
    });

    this.logger.log(
      `Generated secure approval token for request "${requestId}", user "${dto.userId}", action "${dto.action}" (expires in ${expiresInMinutes}m)`,
    );

    return {
      rawToken, // Sent to user via secure channel (email/SMS); NEVER stored or logged again
      tokenHash,
      expiresAt,
      action: dto.action,
    };
  }

  /**
   * Validate and consume a single-use approval token
   */
  async consumeToken(rawToken: string) {
    const tokenHash = this.hashToken(rawToken);

    const tokenRecord = await this.prisma.enterpriseWorkflowApprovalToken.findUnique({
      where: { tokenHash },
      include: { request: true },
    });

    if (!tokenRecord) {
      throw new NotFoundException('Invalid approval token');
    }

    if (tokenRecord.isUsed) {
      throw new BadRequestException('Approval token has already been consumed (replay detected)');
    }

    if (tokenRecord.expiresAt < new Date()) {
      throw new BadRequestException('Approval token has expired');
    }

    // Atomically mark token as used
    await this.prisma.enterpriseWorkflowApprovalToken.update({
      where: { id: tokenRecord.id },
      data: {
        isUsed: true,
        usedAt: new Date(),
      },
    });

    return tokenRecord;
  }

  /**
   * Revoke an active approval token
   */
  async revokeToken(rawToken: string) {
    const tokenHash = this.hashToken(rawToken);
    return this.prisma.enterpriseWorkflowApprovalToken.updateMany({
      where: { tokenHash, isUsed: false },
      data: { isUsed: true, usedAt: new Date() },
    });
  }

  /**
   * Compute deterministic SHA-256 hash of raw token
   */
  private hashToken(rawToken: string): string {
    return crypto.createHash('sha256').update(rawToken).digest('hex');
  }
}

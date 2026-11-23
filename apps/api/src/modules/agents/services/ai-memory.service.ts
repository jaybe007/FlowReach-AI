import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class AiMemoryService {
  private readonly logger = new Logger(AiMemoryService.name);

  constructor(private readonly prisma: PrismaService) {}

  async setMemory(
    organisationId: string,
    userId: string | null,
    memoryKey: string,
    memoryValue: any,
    memoryType: 'ephemeral' | 'user_preference' | 'org_context' = 'ephemeral',
    ttlMinutes = 1440, // 24 hours default
  ) {
    const expiresAt = ttlMinutes > 0 ? new Date(Date.now() + ttlMinutes * 60 * 1000) : null;

    // Filter out potential sensitive keys (credit cards, passwords, etc.)
    const sanitizedValue = this.sanitizeMemory(memoryValue);

    const existing = await this.prisma.aiContextMemory.findFirst({
      where: { organisationId, memoryKey },
    });

    if (existing) {
      return this.prisma.aiContextMemory.update({
        where: { id: existing.id },
        data: {
          memoryValue: sanitizedValue,
          memoryType,
          expiresAt,
        },
      });
    }

    return this.prisma.aiContextMemory.create({
      data: {
        organisationId,
        userId,
        memoryKey,
        memoryType,
        memoryValue: sanitizedValue,
        expiresAt,
      },
    });
  }

  async getMemory(organisationId: string, memoryKey: string) {
    const memory = await this.prisma.aiContextMemory.findFirst({
      where: {
        organisationId,
        memoryKey,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
    });

    return memory ? memory.memoryValue : null;
  }

  async getAllContextMemories(organisationId: string) {
    return this.prisma.aiContextMemory.findMany({
      where: {
        organisationId,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      orderBy: { updatedAt: 'desc' },
      take: 50,
    });
  }

  async clearExpiredMemories() {
    const res = await this.prisma.aiContextMemory.deleteMany({
      where: {
        expiresAt: { lt: new Date() },
      },
    });
    this.logger.log(`Cleaned up ${res.count} expired AI context memories.`);
    return res.count;
  }

  private sanitizeMemory(val: any): any {
    if (typeof val === 'string') {
      return val.replace(/\b(?:\d{4}[ -]?){3}\d{4}\b/g, '[REDACTED_CARD]');
    }
    if (val && typeof val === 'object') {
      const copy = Array.isArray(val) ? [...val] : { ...val };
      for (const k of Object.keys(copy)) {
        if (/password|secret|apikey|token/i.test(k)) {
          copy[k] = '[REDACTED_SECRET]';
        } else {
          copy[k] = this.sanitizeMemory(copy[k]);
        }
      }
      return copy;
    }
    return val;
  }
}

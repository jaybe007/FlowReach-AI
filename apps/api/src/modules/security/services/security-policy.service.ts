import {
  Injectable,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CreateSecurityPolicyDto,
  UpdateSecurityPolicyDto,
} from '../dto/security.dto';
import {
  PolicyCategory,
  PolicyStatus,
  DEFAULT_ENTERPRISE_POLICIES,
} from '@flowreach/shared';

@Injectable()
export class SecurityPolicyService {
  private readonly logger = new Logger(SecurityPolicyService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Automatically populates initial baseline enterprise security policies if empty
   */
  async ensureDefaultPoliciesSeed() {
    const count = await this.prisma.securityPolicy.count();
    if (count === 0) {
      let index = 1;
      for (const p of DEFAULT_ENTERPRISE_POLICIES) {
        if (!p.title || !p.category || !p.content) continue;
        const code = `SEC-POL-${String(index).padStart(3, '0')}`;
        await this.prisma.securityPolicy.create({
          data: {
            code,
            title: p.title,
            category: p.category,
            version: p.version,
            content: p.content,
            status: PolicyStatus.PUBLISHED,
            owner: 'Chief Information Security Officer',
            effectiveDate: new Date(),
            reviewDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year review cycle
          },
        });
        index++;
      }
      this.logger.log(`Initialized default enterprise security policies (${DEFAULT_ENTERPRISE_POLICIES.length} policies)`);
    }
  }

  /**
   * Lists policies with optional category filter
   */
  async listPolicies(category?: PolicyCategory) {
    await this.ensureDefaultPoliciesSeed();

    const where: any = {};
    if (category) where.category = category;

    return this.prisma.securityPolicy.findMany({
      where,
      orderBy: [{ category: 'asc' }, { code: 'asc' }],
    });
  }

  /**
   * Retrieves single policy
   */
  async getPolicyById(id: string) {
    const policy = await this.prisma.securityPolicy.findUnique({
      where: { id },
    });

    if (!policy) {
      throw new NotFoundException(`Security policy #${id} not found`);
    }

    return policy;
  }

  /**
   * Creates new security policy
   */
  async createPolicy(dto: CreateSecurityPolicyDto) {
    const count = await this.prisma.securityPolicy.count();
    const code = `SEC-POL-${String(count + 1).padStart(3, '0')}`;

    return this.prisma.securityPolicy.create({
      data: {
        code,
        title: dto.title,
        category: dto.category,
        version: dto.version || '1.0',
        content: dto.content,
        status: dto.status || PolicyStatus.DRAFT,
        owner: dto.approvedBy || 'Security Operations Committee',
        effectiveDate: new Date(),
        reviewDate: dto.reviewDueAt ? new Date(dto.reviewDueAt) : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      },
    });
  }

  /**
   * Updates existing security policy
   */
  async updatePolicy(id: string, dto: UpdateSecurityPolicyDto) {
    const existing = await this.getPolicyById(id);

    return this.prisma.securityPolicy.update({
      where: { id },
      data: {
        title: dto.title || existing.title,
        category: dto.category || existing.category,
        version: dto.version || existing.version,
        content: dto.content || existing.content,
        status: dto.status || existing.status,
        owner: dto.approvedBy !== undefined ? dto.approvedBy : existing.owner,
        reviewDate: dto.reviewDueAt ? new Date(dto.reviewDueAt) : existing.reviewDate,
      },
    });
  }
}

import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateOrganisationDto } from './dto/create-organisation.dto';
import { UpdateOrganisationDto } from './dto/update-organisation.dto';
import { generateSlug } from '../../common/utils/slug.util';
import { RoleCode } from '@flowreach/shared';

@Injectable()
export class OrganisationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async create(userId: string, dto: CreateOrganisationDto) {
    const name = dto.name.trim();
    let slug = dto.slug ? generateSlug(dto.slug) : generateSlug(name);

    // Verify slug uniqueness
    const existing = await this.prisma.organisation.findUnique({ where: { slug } });
    if (existing) {
      slug = `${slug}-${Math.random().toString(36).substring(2, 6)}`;
    }

    const org = await this.prisma.$transaction(async (tx) => {
      const createdOrg = await tx.organisation.create({
        data: {
          name,
          slug,
          countryCode: dto.countryCode || 'NG',
          currency: dto.currency || 'USD',
          status: 'active',
        },
      });

      // Add creator as member
      await tx.organisationMember.create({
        data: {
          organisationId: createdOrg.id,
          userId,
          status: 'active',
        },
      });

      // Find or create ORG_OWNER role
      let ownerRole = await tx.role.findFirst({
        where: { code: RoleCode.ORG_OWNER },
      });

      if (!ownerRole) {
        ownerRole = await tx.role.create({
          data: {
            name: 'Organisation Owner',
            code: RoleCode.ORG_OWNER,
            description: 'Complete administrative and commercial ownership',
            isSystemRole: true,
          },
        });
      }

      // Assign ORG_OWNER role to creator
      await tx.userRole.create({
        data: {
          organisationId: createdOrg.id,
          userId,
          roleId: ownerRole.id,
        },
      });

      return createdOrg;
    });

    await this.auditService.log({
      organisationId: org.id,
      userId,
      action: 'organisation.created',
      resource: 'organisation',
      resourceId: org.id,
      details: { name: org.name, slug: org.slug },
    });

    return org;
  }

  async findById(organisationId: string) {
    const org = await this.prisma.organisation.findUnique({
      where: { id: organisationId },
      include: {
        _count: {
          select: {
            members: true,
          },
        },
      },
    });

    if (!org) {
      throw new NotFoundException('Organisation not found');
    }

    return org;
  }

  async findBySlug(slug: string) {
    const org = await this.prisma.organisation.findUnique({
      where: { slug },
    });

    if (!org) {
      throw new NotFoundException(`Organisation with slug "${slug}" not found`);
    }

    return org;
  }

  async update(organisationId: string, dto: UpdateOrganisationDto, userId: string) {
    await this.findById(organisationId);

    const updated = await this.prisma.organisation.update({
      where: { id: organisationId },
      data: {
        name: dto.name?.trim(),
        countryCode: dto.countryCode,
        currency: dto.currency,
        settings: dto.settings,
      },
    });

    await this.auditService.log({
      organisationId,
      userId,
      action: 'organisation.updated',
      resource: 'organisation',
      resourceId: organisationId,
      details: dto,
    });

    return updated;
  }

  async suspend(organisationId: string, userId: string) {
    const updated = await this.prisma.organisation.update({
      where: { id: organisationId },
      data: { status: 'suspended' },
    });

    await this.auditService.log({
      organisationId,
      userId,
      action: 'organisation.suspended',
      resource: 'organisation',
      resourceId: organisationId,
    });

    return updated;
  }

  async reactivate(organisationId: string, userId: string) {
    const updated = await this.prisma.organisation.update({
      where: { id: organisationId },
      data: { status: 'active' },
    });

    await this.auditService.log({
      organisationId,
      userId,
      action: 'organisation.reactivated',
      resource: 'organisation',
      resourceId: organisationId,
    });

    return updated;
  }

  async listUserOrganisations(userId: string) {
    const memberships = await this.prisma.organisationMember.findMany({
      where: { userId, status: 'active' },
      include: {
        organisation: {
          include: {
            _count: {
              select: { members: true },
            },
          },
        },
      },
    });

    // Also fetch user roles for each organisation
    const userRoles = await this.prisma.userRole.findMany({
      where: { userId },
      include: { role: true },
    });

    return memberships.map((m) => {
      const orgRoles = userRoles
        .filter((ur) => ur.organisationId === m.organisationId)
        .map((ur) => ur.role.name);

      return {
        ...m.organisation,
        memberStatus: m.status,
        joinedAt: m.joinedAt,
        roles: orgRoles,
      };
    });
  }
}

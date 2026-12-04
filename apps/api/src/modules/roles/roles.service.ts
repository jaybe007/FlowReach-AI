import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateRoleDto } from './dto/create-role.dto';

@Injectable()
export class RolesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async listRoles(organisationId?: string) {
    const roles = await this.prisma.role.findMany({
      where: {
        OR: [
          { isSystemRole: true },
          ...(organisationId ? [{ organisationId }] : []),
        ],
      },
      include: {
        rolePermissions: {
          include: {
            permission: true,
          },
        },
        _count: {
          select: { userRoles: true },
        },
      },
      orderBy: [{ isSystemRole: 'desc' }, { name: 'asc' }],
    });

    return roles.map((r) => ({
      id: r.id,
      name: r.name,
      code: r.code,
      description: r.description,
      isSystemRole: r.isSystemRole,
      organisationId: r.organisationId,
      userCount: r._count.userRoles,
      permissions: r.rolePermissions.map((rp) => rp.permission),
    }));
  }

  async listPermissions() {
    return this.prisma.permission.findMany({
      orderBy: [{ category: 'asc' }, { code: 'asc' }],
    });
  }

  async createRole(organisationId: string, dto: CreateRoleDto, userId: string) {
    const code = dto.code.toUpperCase().trim();

    // Check code uniqueness within organisation
    const existing = await this.prisma.role.findFirst({
      where: {
        code,
        OR: [{ organisationId: null }, { organisationId }],
      },
    });
    if (existing) {
      throw new ConflictException(`Role code "${code}" already exists`);
    }

    // Verify permissions exist
    const permissions = await this.prisma.permission.findMany({
      where: { code: { in: dto.permissionCodes } },
    });

    const role = await this.prisma.$transaction(async (tx) => {
      const created = await tx.role.create({
        data: {
          organisationId,
          name: dto.name.trim(),
          code,
          description: dto.description?.trim(),
          isSystemRole: false,
        },
      });

      // Create role permissions
      for (const perm of permissions) {
        await tx.rolePermission.create({
          data: {
            roleId: created.id,
            permissionId: perm.id,
          },
        });
      }

      return created;
    });

    await this.auditService.log({
      organisationId,
      userId,
      action: 'role.created',
      resource: 'role',
      resourceId: role.id,
      details: {
        name: role.name,
        code: role.code,
        permissionCodes: permissions.map((p) => p.code),
        permissionCount: permissions.length,
      },
    });

    return this.listRoles(organisationId);
  }
}

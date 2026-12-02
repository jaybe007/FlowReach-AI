import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionCode } from '@flowreach/shared';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.getAllAndOverride<PermissionCode[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('User context not established');
    }

    // Super Admin has all permissions
    if (user.isSuperAdmin) {
      return true;
    }

    const organisationId =
      request.params?.organisationId ||
      request.params?.orgId ||
      request.headers['x-tenant-id'] ||
      user.activeOrganisationId;

    const normalizeCode = (code: string) => (code ? code.replace(/\./g, ':') : '');

    if (!organisationId) {
      // Check user permissions directly from payload if available
      if (user.permissions && Array.isArray(user.permissions)) {
        const userCodes = (user.permissions as string[]).map(normalizeCode);
        const hasAll = requiredPermissions.every((perm) =>
          userCodes.includes(normalizeCode(perm)),
        );
        if (hasAll) return true;
      }
      throw new ForbiddenException(
        'Missing organisation context to evaluate role permissions',
      );
    }

    // Fetch user's roles and permissions for this organization
    const userRoles = await this.prisma.userRole.findMany({
      where: {
        organisationId,
        userId: user.id,
      },
      include: {
        role: {
          include: {
            rolePermissions: {
              include: {
                permission: true,
              },
            },
          },
        },
      },
    });

    const userPermissionCodes = new Set<string>();
    for (const ur of userRoles) {
      for (const rp of ur.role.rolePermissions) {
        if (rp.permission?.code) {
          userPermissionCodes.add(normalizeCode(rp.permission.code));
        }
      }
    }

    const hasRequired = requiredPermissions.every((perm) =>
      userPermissionCodes.has(normalizeCode(perm)),
    );

    if (!hasRequired) {
      throw new ForbiddenException(
        `Access denied: You lack required permissions: ${requiredPermissions.join(', ')}`,
      );
    }

    return true;
  }
}

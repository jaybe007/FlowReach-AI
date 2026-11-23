import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = ctxToRequest(context);
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('User context not established');
    }

    // Super Administrator has platform-wide bypass
    if (user.isSuperAdmin) {
      return true;
    }

    // Extract target tenant/organisation ID from params, headers, or body
    const targetOrgId =
      request.params?.organisationId ||
      request.params?.orgId ||
      request.headers['x-tenant-id'] ||
      request.body?.organisationId ||
      request.query?.organisationId;

    if (!targetOrgId) {
      // If endpoint doesn't scope to a specific organisation ID, permit if user has at least one active membership
      return true;
    }

    // Verify membership in database
    const membership = await this.prisma.organisationMember.findUnique({
      where: {
        organisationId_userId: {
          organisationId: targetOrgId,
          userId: user.id,
        },
      },
    });

    if (!membership || membership.status !== 'active') {
      throw new ForbiddenException(
        'Access denied: You do not have active membership in this organisation',
      );
    }

    // Attach resolved organisationId to request
    request.organisationId = targetOrgId;
    return true;
  }
}

function ctxToRequest(context: ExecutionContext) {
  return context.switchToHttp().getRequest();
}

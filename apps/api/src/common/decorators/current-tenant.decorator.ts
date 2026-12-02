import { createParamDecorator, ExecutionContext, ForbiddenException } from '@nestjs/common';

export const CurrentTenant = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest();
    // Prefer resolved/validated organisationId from TenantGuard
    const tenantId =
      request.organisationId ||
      request.headers['x-tenant-id'] ||
      request.params?.organisationId ||
      request.params?.orgId ||
      request.user?.activeOrganisationId;

    if (!tenantId) {
      throw new ForbiddenException('Tenant context not established. Set X-Tenant-Id header.');
    }

    return tenantId as string;
  },
);

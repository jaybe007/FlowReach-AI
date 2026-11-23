import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentTenant = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest();
    // Resolve from header X-Tenant-Id or query/params or active user claims
    const tenantId =
      request.headers['x-tenant-id'] ||
      request.params?.organisationId ||
      request.params?.orgId ||
      request.user?.activeOrganisationId;

    return tenantId as string;
  },
);

import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { REQUIRE_FEATURE_KEY } from '../decorators/require-feature.decorator';
import { FeatureKey } from '@flowreach/shared';
import { SaasEntitlementService } from '../services/saas-entitlement.service';

@Injectable()
export class EntitlementGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly entitlementService: SaasEntitlementService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredFeature = this.reflector.getAllAndOverride<FeatureKey>(
      REQUIRE_FEATURE_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredFeature) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const organisationId =
      user?.currentOrganisationId ||
      request.headers['x-organisation-id'] ||
      request.params?.organisationId;

    if (!organisationId) {
      // If no organisation context is determined, pass through or deny depending on route
      return true;
    }

    // Platform super admins bypass feature checks
    if (user?.isSuperAdmin) {
      return true;
    }

    const hasAccess = await this.entitlementService.checkFeatureAccess(
      organisationId,
      requiredFeature,
    );

    if (!hasAccess) {
      throw new ForbiddenException(
        `Your organization does not have access to the "${requiredFeature}" feature. Please upgrade your subscription plan.`,
      );
    }

    return true;
  }
}

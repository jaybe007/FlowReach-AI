import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SCOPES_KEY } from '../decorators/require-scopes.decorator';

@Injectable()
export class RequireScopesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredScopes = this.reflector.getAllAndOverride<string[]>(SCOPES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredScopes || requiredScopes.length === 0) {
      return true; // No specific scopes required for this handler
    }

    const request = context.switchToHttp().getRequest();
    const grantedScopes: string[] = request.scopes || [];

    const hasAllScopes = requiredScopes.every((scope) => grantedScopes.includes(scope));

    if (!hasAllScopes) {
      const missingScopes = requiredScopes.filter((scope) => !grantedScopes.includes(scope));
      throw new ForbiddenException(
        `Insufficient scope permissions. Missing required scope(s): ${missingScopes.join(', ')}`,
      );
    }

    return true;
  }
}

import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { IAuthUser } from '@flowreach/shared';

@Injectable()
export class SuperAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user as IAuthUser;

    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }

    if (!user.isSuperAdmin) {
      throw new ForbiddenException(
        'Platform Super Administrator privilege required to access this resource',
      );
    }

    return true;
  }
}

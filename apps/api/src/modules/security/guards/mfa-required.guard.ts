import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class MfaRequiredGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('User context not established');
    }

    // Check user's MFA status from database
    const dbUser = await this.prisma.user.findUnique({
      where: { id: user.id },
      select: { mfaSecret: true, isSuperAdmin: true },
    });

    if (!dbUser) {
      throw new ForbiddenException('User record not found');
    }

    // If user has MFA enabled, require that session token has completed MFA challenge
    if (dbUser.mfaSecret && user.isMfaVerified === false) {
      throw new ForbiddenException(
        'MFA verification required: Please submit your authenticator TOTP or recovery code to access this resource.',
      );
    }

    return true;
  }
}

import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { IJwtPayload, IAuthUser } from '@flowreach/shared';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey:
        configService.get<string>('JWT_ACCESS_SECRET') ||
        'flowreach_jwt_access_super_secret_key_change_in_production_2026',
    });
  }

  async validate(payload: IJwtPayload): Promise<IAuthUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        memberships: {
          include: {
            organisation: true,
          },
        },
        userRoles: {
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
        },
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('User account is inactive or not found');
    }

    // Determine active organisation (from payload, or first membership)
    const activeOrgId =
      payload.organisationId ||
      user.memberships.find((m) => m.status === 'active')?.organisationId ||
      null;

    // Filter roles and permissions for active organisation
    const roles: string[] = [];
    const permissions: string[] = [];

    for (const ur of user.userRoles) {
      if (!activeOrgId || ur.organisationId === activeOrgId) {
        roles.push(ur.role.code);
        for (const rp of ur.role.rolePermissions) {
          permissions.push(rp.permission.code);
        }
      }
    }

    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      isSuperAdmin: user.isSuperAdmin,
      isEmailVerified: user.isEmailVerified,
      activeOrganisationId: activeOrgId,
      roles: Array.from(new Set(roles)),
      permissions: Array.from(new Set(permissions)),
    };
  }
}

import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { AuditService } from '../audit/audit.service';
import { MfaService } from '../security/services/mfa.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { generateSlug } from '../../common/utils/slug.util';
import {
  ILoginResponse,
  ITokenPair,
  IJwtPayload,
  RoleCode,
} from '@flowreach/shared';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly accessExpiration: string;
  private readonly refreshExpiration: string;
  private readonly refreshSecret: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly emailService: EmailService,
    private readonly auditService: AuditService,
    private readonly mfaService?: MfaService,
  ) {
    this.accessExpiration = this.configService.get<string>('JWT_ACCESS_EXPIRATION', '15m');
    this.refreshExpiration = this.configService.get<string>('JWT_REFRESH_EXPIRATION', '7d');
    this.refreshSecret =
      this.configService.get<string>('JWT_REFRESH_SECRET') ||
      'flowreach_jwt_refresh_super_secret_key_change_in_production_2026';
  }

  async register(
    dto: RegisterDto,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<ILoginResponse> {
    const email = dto.email.toLowerCase().trim();

    // 1. Check existing user
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });
    if (existingUser) {
      throw new ConflictException('An account with this email address already exists');
    }

    // 2. Hash password
    const passwordHash = await bcrypt.hash(dto.password, 12);

    // 3. Create user in transaction
    const result = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          firstName: dto.firstName.trim(),
          lastName: dto.lastName.trim(),
          phone: dto.phone?.trim() || null,
          isEmailVerified: false,
          lastLoginIp: ipAddress,
        },
      });

      let organisation: any = null;

      // Handle Invitation Token
      if (dto.inviteToken) {
        const invitation = await tx.organisationInvitation.findUnique({
          where: { token: dto.inviteToken },
          include: { organisation: true, role: true },
        });

        if (
          invitation &&
          invitation.status === 'pending' &&
          invitation.expiresAt > new Date()
        ) {
          // Add to org
          await tx.organisationMember.create({
            data: {
              organisationId: invitation.organisationId,
              userId: user.id,
              status: 'active',
            },
          });

          // Assign role
          await tx.userRole.create({
            data: {
              organisationId: invitation.organisationId,
              userId: user.id,
              roleId: invitation.roleId,
            },
          });

          // Mark invitation accepted
          await tx.organisationInvitation.update({
            where: { id: invitation.id },
            data: { status: 'accepted' },
          });

          organisation = invitation.organisation;
        }
      }

      // Handle Organisation Creation if requested and no invite
      if (!organisation && dto.organisationName) {
        const orgName = dto.organisationName.trim();
        let slug = generateSlug(orgName);

        // Check slug uniqueness
        const existingSlug = await tx.organisation.findUnique({ where: { slug } });
        if (existingSlug) {
          slug = `${slug}-${Math.random().toString(36).substring(2, 6)}`;
        }

        organisation = await tx.organisation.create({
          data: {
            name: orgName,
            slug,
            countryCode: 'NG',
            currency: 'USD',
            status: 'active',
          },
        });

        // Add member
        await tx.organisationMember.create({
          data: {
            organisationId: organisation.id,
            userId: user.id,
            status: 'active',
          },
        });

        // Find or create ORG_OWNER role
        let ownerRole = await tx.role.findFirst({
          where: { code: RoleCode.ORG_OWNER },
        });

        if (!ownerRole) {
          ownerRole = await tx.role.create({
            data: {
              name: 'Organisation Owner',
              code: RoleCode.ORG_OWNER,
              description: 'Complete administrative and commercial ownership',
              isSystemRole: true,
            },
          });
        }

        // Assign ORG_OWNER role
        await tx.userRole.create({
          data: {
            organisationId: organisation.id,
            userId: user.id,
            roleId: ownerRole.id,
          },
        });
      }

      // 4. Create verification token
      const verificationToken = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

      await tx.emailVerificationToken.create({
        data: {
          userId: user.id,
          token: verificationToken,
          expiresAt,
        },
      });

      return { user, organisation, verificationToken };
    });

    // 5. Send verification email (asynchronous, non-blocking)
    this.emailService
      .sendVerificationEmail(
        result.user.email,
        result.user.firstName,
        result.verificationToken,
      )
      .catch((err) => this.logger.error(`Failed to send verification email: ${err.message}`));

    // 6. Record audit log
    await this.auditService.log({
      organisationId: result.organisation?.id || null,
      userId: result.user.id,
      action: 'auth.register',
      resource: 'user',
      resourceId: result.user.id,
      details: { email: result.user.email },
      ipAddress,
      userAgent,
    });

    // 7. Generate tokens and session
    const tokens = await this.generateTokenPair(
      result.user.id,
      result.user.email,
      result.organisation?.id,
      false,
      ipAddress,
      userAgent,
    );

    return {
      user: {
        id: result.user.id,
        email: result.user.email,
        firstName: result.user.firstName,
        lastName: result.user.lastName,
        phone: result.user.phone,
        isSuperAdmin: false,
        isEmailVerified: false,
        activeOrganisationId: result.organisation?.id || null,
        roles: result.organisation ? [RoleCode.ORG_OWNER] : [],
        permissions: [],
      },
      tokens,
      organisation: result.organisation
        ? {
            id: result.organisation.id,
            name: result.organisation.name,
            slug: result.organisation.slug,
            role: RoleCode.ORG_OWNER,
          }
        : null,
    };
  }

  async login(
    dto: LoginDto,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<ILoginResponse> {
    const email = dto.email.toLowerCase().trim();

    // 1. Fetch user
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        memberships: {
          include: { organisation: true },
        },
        userRoles: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      await this.auditService.log({
        action: 'auth.failed_attempt',
        resource: 'user',
        details: { email, reason: 'user_not_found' },
        ipAddress,
        userAgent,
      });
      throw new UnauthorizedException('Invalid email or password');
    }

    const activeMembership = user.memberships?.find((m) => m.status === 'active');
    const activeOrg = activeMembership ? activeMembership.organisation : null;
    const activeOrgId = activeOrg?.id || activeMembership?.organisationId || null;

    if (!user.isActive) {
      await this.auditService.log({
        organisationId: activeOrgId,
        userId: user.id,
        action: 'auth.failed_attempt',
        resource: 'user',
        resourceId: user.id,
        details: { email, reason: 'account_inactive' },
        ipAddress,
        userAgent,
      });
      throw new UnauthorizedException('Your account has been deactivated. Please contact support.');
    }

    // 1b. Brute-force account lockout protection
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const remainingMinutes = Math.ceil(
        (user.lockedUntil.getTime() - Date.now()) / (60 * 1000),
      );
      await this.auditService.log({
        organisationId: activeOrgId,
        userId: user.id,
        action: 'auth.failed_attempt',
        resource: 'user',
        resourceId: user.id,
        details: { email, reason: 'account_locked', remainingMinutes },
        ipAddress,
        userAgent,
      });
      await this.auditService.log({
        organisationId: activeOrgId,
        userId: user.id,
        action: 'security.suspicious_activity',
        resource: 'user',
        resourceId: user.id,
        details: {
          signal: 'locked_account_login_attempt',
          email,
          remainingMinutes,
        },
        ipAddress,
        userAgent,
      });
      throw new UnauthorizedException(
        `Account is temporarily locked due to repeated failed login attempts. Please try again in ${remainingMinutes} minute(s).`,
      );
    }

    // 2. Validate password
    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      const currentAttempts = (user.failedLoginAttempts || 0) + 1;
      const shouldLock = currentAttempts >= 5;
      const lockedUntil = shouldLock ? new Date(Date.now() + 15 * 60 * 1000) : null;

      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: currentAttempts,
          lockedUntil,
        },
      });

      await this.auditService.log({
        organisationId: activeOrgId,
        userId: user.id,
        action: 'auth.failed_attempt',
        resource: 'user',
        resourceId: user.id,
        details: { email, reason: 'invalid_password', attempts: currentAttempts, locked: shouldLock },
        ipAddress,
        userAgent,
      });

      if (shouldLock) {
        await this.auditService.log({
          organisationId: activeOrgId,
          userId: user.id,
          action: 'auth.account_locked',
          resource: 'user',
          resourceId: user.id,
          details: { email, attempts: currentAttempts, lockoutMinutes: 15 },
          ipAddress,
          userAgent,
        });
        await this.auditService.log({
          organisationId: activeOrgId,
          userId: user.id,
          action: 'security.suspicious_activity',
          resource: 'user',
          resourceId: user.id,
          details: {
            signal: 'brute_force_lockout',
            email,
            attempts: currentAttempts,
            lockoutMinutes: 15,
          },
          ipAddress,
          userAgent,
        });
        throw new UnauthorizedException(
          'Account has been temporarily locked for 15 minutes due to 5 consecutive failed login attempts.',
        );
      }
      throw new UnauthorizedException('Invalid email or password');
    }

    // 2b. Multi-Factor Authentication Check
    if (user.mfaSecret) {
      if (!dto.mfaCode) {
        throw new UnauthorizedException('MFA_REQUIRED: Multi-Factor Authentication code required');
      }
      if (this.mfaService) {
        const isMfaValid = await this.mfaService.verifyMfaCode(user.id, dto.mfaCode);
        if (!isMfaValid) {
          await this.auditService.log({
            organisationId: activeOrgId,
            userId: user.id,
            action: 'auth.mfa_failed',
            resource: 'user',
            resourceId: user.id,
            details: { email, reason: 'invalid_mfa_code' },
            ipAddress,
            userAgent,
          });
          await this.auditService.log({
            organisationId: activeOrgId,
            userId: user.id,
            action: 'security.suspicious_activity',
            resource: 'user',
            resourceId: user.id,
            details: { signal: 'invalid_mfa_code', email },
            ipAddress,
            userAgent,
          });
          throw new UnauthorizedException('Invalid Multi-Factor Authentication code');
        }
      }
    }

    const previousLoginIp = user.lastLoginIp;

    // 3. Update last login and reset failed login attempts
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        lastLoginAt: new Date(),
        lastLoginIp: ipAddress,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });

    // 4. Default organisation already resolved above (activeOrg)

    // 5. Extract roles & permissions
    const roles: string[] = [];
    const permissions: string[] = [];
    for (const ur of user.userRoles) {
      if (!activeOrg || ur.organisationId === activeOrg.id) {
        roles.push(ur.role.code);
        for (const rp of ur.role.rolePermissions) {
          permissions.push(rp.permission.code);
        }
      }
    }

    // 6. Generate tokens
    const tokens = await this.generateTokenPair(
      user.id,
      user.email,
      activeOrg?.id,
      user.isSuperAdmin,
      ipAddress,
      userAgent,
    );

    // 7. Audit log
    await this.auditService.log({
      organisationId: activeOrgId,
      userId: user.id,
      action: 'auth.login',
      resource: 'user',
      resourceId: user.id,
      details: { email: user.email, mfaUsed: Boolean(user.mfaSecret) },
      ipAddress,
      userAgent,
    });

    if (previousLoginIp && ipAddress && previousLoginIp !== ipAddress) {
      await this.auditService.log({
        organisationId: activeOrgId,
        userId: user.id,
        action: 'security.suspicious_activity',
        resource: 'user',
        resourceId: user.id,
        details: {
          signal: 'new_ip_login',
          email: user.email,
          previousIp: previousLoginIp,
          newIp: ipAddress,
        },
        ipAddress,
        userAgent,
      });
    }

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        isSuperAdmin: user.isSuperAdmin,
        isEmailVerified: user.isEmailVerified,
        activeOrganisationId: activeOrg?.id || null,
        roles: Array.from(new Set(roles)),
        permissions: Array.from(new Set(permissions)),
      },
      tokens,
      organisation: activeOrg
        ? {
            id: activeOrg.id,
            name: activeOrg.name,
            slug: activeOrg.slug,
            role: roles[0] || 'MEMBER',
          }
        : null,
    };
  }

  async refreshToken(
    refreshToken: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<ITokenPair> {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.refreshSecret,
      }) as IJwtPayload;

      // Hash token to look up session
      const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
      const session = await this.prisma.userSession.findUnique({
        where: { refreshTokenHash: tokenHash },
        include: { user: true },
      });

      if (!session || session.isRevoked || session.expiresAt < new Date()) {
        if (session?.isRevoked) {
          await this.auditService.log({
            organisationId: payload.organisationId || null,
            userId: session.userId,
            action: 'security.suspicious_activity',
            resource: 'session',
            resourceId: session.id,
            details: {
              signal: 'revoked_refresh_token_reuse',
              email: session.user?.email,
            },
            ipAddress,
            userAgent,
          });
        }
        throw new UnauthorizedException('Session expired or revoked. Please log in again.');
      }

      // Rotate: Revoke current session
      await this.prisma.userSession.update({
        where: { id: session.id },
        data: { isRevoked: true },
      });

      // Issue new token pair & new session
      return this.generateTokenPair(
        session.userId,
        session.user.email,
        payload.organisationId,
        session.user.isSuperAdmin,
        ipAddress,
        userAgent,
      );
    } catch (err: any) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  async logout(userId: string, refreshToken?: string): Promise<void> {
    if (refreshToken) {
      const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
      await this.prisma.userSession.updateMany({
        where: { userId, refreshTokenHash: tokenHash },
        data: { isRevoked: true },
      });
    }

    await this.auditService.log({
      userId,
      action: 'auth.logout',
      resource: 'session',
    });
  }

  async verifyEmail(token: string, ipAddress?: string): Promise<{ message: string }> {
    const record = await this.prisma.emailVerificationToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!record) {
      throw new BadRequestException('Invalid or expired email verification link');
    }

    if (record.expiresAt < new Date()) {
      await this.prisma.emailVerificationToken.delete({ where: { id: record.id } });
      throw new BadRequestException('Verification link has expired. Please request a new one.');
    }

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: record.userId },
        data: { isEmailVerified: true },
      }),
      this.prisma.emailVerificationToken.delete({
        where: { id: record.id },
      }),
    ]);

    await this.auditService.log({
      userId: record.userId,
      action: 'auth.email_verified',
      resource: 'user',
      resourceId: record.userId,
      ipAddress,
    });

    return { message: 'Your email address has been successfully verified.' };
  }

  async forgotPassword(email: string, ipAddress?: string): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (!user) {
      // Return success message regardless to prevent user enumeration
      return { message: 'If an account exists with this email, instructions have been sent.' };
    }

    // Create reset token
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await this.prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token,
        expiresAt,
      },
    });

    this.emailService
      .sendPasswordResetEmail(user.email, user.firstName, token)
      .catch((err) => this.logger.error(`Failed to send password reset email: ${err.message}`));

    await this.auditService.log({
      userId: user.id,
      action: 'auth.password_reset_request',
      resource: 'user',
      resourceId: user.id,
      ipAddress,
    });

    return { message: 'If an account exists with this email, instructions have been sent.' };
  }

  async resetPassword(dto: ResetPasswordDto, ipAddress?: string): Promise<{ message: string }> {
    const record = await this.prisma.passwordResetToken.findUnique({
      where: { token: dto.token },
    });

    if (!record || record.isUsed || record.expiresAt < new Date()) {
      throw new BadRequestException('Invalid or expired password reset token');
    }

    const newHash = await bcrypt.hash(dto.newPassword, 12);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash: newHash },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { isUsed: true },
      }),
      // Revoke all existing sessions for security
      this.prisma.userSession.updateMany({
        where: { userId: record.userId },
        data: { isRevoked: true },
      }),
    ]);

    await this.auditService.log({
      userId: record.userId,
      action: 'auth.password_reset_complete',
      resource: 'user',
      resourceId: record.userId,
      ipAddress,
    });

    return { message: 'Password has been successfully reset. Please log in with your new password.' };
  }

  async switchOrganisation(
    userId: string,
    targetOrganisationId: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<ILoginResponse> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        memberships: {
          include: { organisation: true },
        },
        userRoles: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: { permission: true },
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

    // Verify active membership in target organisation (unless super admin)
    const targetMembership = user.memberships.find(
      (m) => m.organisationId === targetOrganisationId && m.status === 'active',
    );

    if (!targetMembership && !user.isSuperAdmin) {
      await this.auditService.log({
        organisationId: targetOrganisationId,
        userId: user.id,
        action: 'auth.failed_attempt',
        resource: 'organisation',
        resourceId: targetOrganisationId,
        details: { reason: 'unauthorised_switch_attempt', targetOrganisationId },
        ipAddress,
        userAgent,
      });
      await this.auditService.log({
        organisationId: targetOrganisationId,
        userId: user.id,
        action: 'security.suspicious_activity',
        resource: 'organisation',
        resourceId: targetOrganisationId,
        details: { signal: 'unauthorised_org_switch', targetOrganisationId },
        ipAddress,
        userAgent,
      });
      throw new ForbiddenException(
        'Access denied: You do not have active membership in this organisation',
      );
    }

    const targetOrg = targetMembership
      ? targetMembership.organisation
      : await this.prisma.organisation.findUnique({ where: { id: targetOrganisationId } });

    if (!targetOrg || targetOrg.status !== 'active') {
      throw new ForbiddenException('Target organisation is suspended or not found');
    }

    // Extract roles & permissions for target organisation
    const roles: string[] = [];
    const permissions: string[] = [];
    for (const ur of user.userRoles) {
      if (ur.organisationId === targetOrg.id) {
        roles.push(ur.role.code);
        for (const rp of ur.role.rolePermissions) {
          permissions.push(rp.permission.code);
        }
      }
    }

    // Generate tokens with new organisation context
    const tokens = await this.generateTokenPair(
      user.id,
      user.email,
      targetOrg.id,
      user.isSuperAdmin,
      ipAddress,
      userAgent,
    );

    await this.auditService.log({
      organisationId: targetOrg.id,
      userId: user.id,
      action: 'auth.login',
      resource: 'organisation',
      resourceId: targetOrg.id,
      details: { action: 'switch_organisation', targetOrganisationId: targetOrg.id },
      ipAddress,
      userAgent,
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        isSuperAdmin: user.isSuperAdmin,
        isEmailVerified: user.isEmailVerified,
        activeOrganisationId: targetOrg.id,
        roles: Array.from(new Set(roles)),
        permissions: Array.from(new Set(permissions)),
      },
      tokens,
      organisation: {
        id: targetOrg.id,
        name: targetOrg.name,
        slug: targetOrg.slug,
        role: roles[0] || 'member',
      },
    };
  }

  private async generateTokenPair(
    userId: string,
    email: string,
    organisationId?: string | null,
    isSuperAdmin: boolean = false,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<ITokenPair> {
    const payload: IJwtPayload = {
      sub: userId,
      email,
      organisationId: organisationId || undefined,
      isSuperAdmin,
    };

    const accessToken = this.jwtService.sign(payload);

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.refreshSecret,
      expiresIn: this.refreshExpiration,
    });

    // Hash refresh token for DB storage
    const refreshTokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await this.prisma.userSession.create({
      data: {
        userId,
        refreshTokenHash,
        ipAddress,
        userAgent,
        expiresAt,
      },
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: 900, // 15 mins in seconds
    };
  }
}

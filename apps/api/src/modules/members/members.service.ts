import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { AuditService } from '../audit/audit.service';
import { InviteMemberDto } from './dto/invite-member.dto';
import { RoleCode } from '@flowreach/shared';

@Injectable()
export class MembersService {
  private readonly logger = new Logger(MembersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly auditService: AuditService,
  ) {}

  async listMembers(organisationId: string) {
    const members = await this.prisma.organisationMember.findMany({
      where: { organisationId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
            isActive: true,
            lastLoginAt: true,
          },
        },
      },
    });

    const userRoles = await this.prisma.userRole.findMany({
      where: { organisationId },
      include: { role: true },
    });

    return members.map((m) => {
      const roles = userRoles
        .filter((ur) => ur.userId === m.userId)
        .map((ur) => ({
          id: ur.role.id,
          name: ur.role.name,
          code: ur.role.code,
        }));

      return {
        id: m.id,
        organisationId: m.organisationId,
        userId: m.userId,
        status: m.status,
        joinedAt: m.joinedAt,
        user: m.user,
        roles,
      };
    });
  }

  async inviteMember(
    organisationId: string,
    inviterId: string,
    dto: InviteMemberDto,
  ) {
    const email = dto.email.toLowerCase().trim();

    // 1. Verify organisation exists
    const org = await this.prisma.organisation.findUnique({
      where: { id: organisationId },
    });
    if (!org) {
      throw new NotFoundException('Organisation not found');
    }

    // 2. Verify role exists
    const role = await this.prisma.role.findFirst({
      where: {
        id: dto.roleId,
        OR: [{ organisationId: null }, { organisationId }],
      },
    });
    if (!role) {
      throw new NotFoundException('Role not found or not accessible');
    }

    // 3. Check if user is already an active member
    const existingUser = await this.prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      const activeMember = await this.prisma.organisationMember.findUnique({
        where: {
          organisationId_userId: {
            organisationId,
            userId: existingUser.id,
          },
        },
      });
      if (activeMember && activeMember.status === 'active') {
        throw new ConflictException('This user is already an active member of this organisation');
      }
    }

    // 4. Check for pending invitation
    const pendingInvite = await this.prisma.organisationInvitation.findFirst({
      where: {
        organisationId,
        email,
        status: 'pending',
        expiresAt: { gt: new Date() },
      },
    });
    if (pendingInvite) {
      throw new ConflictException('An active invitation is already pending for this email');
    }

    // 5. Fetch inviter info
    const inviter = await this.prisma.user.findUnique({ where: { id: inviterId } });

    // 6. Create invitation
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const invitation = await this.prisma.organisationInvitation.create({
      data: {
        organisationId,
        email,
        roleId: role.id,
        token,
        invitedById: inviterId,
        status: 'pending',
        expiresAt,
      },
    });

    // 7. Send invitation email
    this.emailService
      .sendInvitationEmail(
        email,
        org.name,
        inviter ? `${inviter.firstName} ${inviter.lastName}` : 'A team member',
        role.name,
        token,
      )
      .catch((err) => this.logger.error(`Failed to send invitation email: ${err.message}`));

    // 8. Audit log
    await this.auditService.log({
      organisationId,
      userId: inviterId,
      action: 'member.invited',
      resource: 'invitation',
      resourceId: invitation.id,
      details: { email, roleName: role.name, roleCode: role.code },
    });

    return {
      id: invitation.id,
      email: invitation.email,
      role: { id: role.id, name: role.name },
      status: invitation.status,
      expiresAt: invitation.expiresAt,
      createdAt: invitation.createdAt,
    };
  }

  async listInvitations(organisationId: string) {
    return this.prisma.organisationInvitation.findMany({
      where: { organisationId },
      include: {
        role: { select: { id: true, name: true, code: true } },
        invitedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async cancelInvitation(
    organisationId: string,
    invitationId: string,
    userId: string,
  ) {
    const invite = await this.prisma.organisationInvitation.findFirst({
      where: { id: invitationId, organisationId },
    });
    if (!invite) {
      throw new NotFoundException('Invitation not found');
    }

    await this.prisma.organisationInvitation.update({
      where: { id: invitationId },
      data: { status: 'canceled' },
    });

    await this.auditService.log({
      organisationId,
      userId,
      action: 'member.invitation_cancelled',
      resource: 'invitation',
      resourceId: invitationId,
      details: { email: invite.email, status: 'canceled' },
    });

    return { message: 'Invitation canceled successfully' };
  }

  async updateMemberRole(
    organisationId: string,
    memberUserId: string,
    roleId: string,
    actorId: string,
  ) {
    // Verify target membership exists
    const membership = await this.prisma.organisationMember.findUnique({
      where: {
        organisationId_userId: {
          organisationId,
          userId: memberUserId,
        },
      },
    });
    if (!membership) {
      throw new NotFoundException('Member not found in this organisation');
    }

    // Verify role exists
    const role = await this.prisma.role.findFirst({
      where: {
        id: roleId,
        OR: [{ organisationId: null }, { organisationId }],
      },
    });
    if (!role) {
      throw new NotFoundException('Role not found');
    }

    // Capture existing roles for forensic role-change trail
    const previousUserRoles = await this.prisma.userRole.findMany({
      where: { organisationId, userId: memberUserId },
      include: { role: { select: { code: true, name: true } } },
    });
    const previousRoles = previousUserRoles.map((ur) => ur.role.code);

    // Replace user roles in this organisation
    await this.prisma.$transaction([
      this.prisma.userRole.deleteMany({
        where: { organisationId, userId: memberUserId },
      }),
      this.prisma.userRole.create({
        data: {
          organisationId,
          userId: memberUserId,
          roleId: role.id,
        },
      }),
    ]);

    await this.auditService.log({
      organisationId,
      userId: actorId,
      action: 'role.assigned',
      resource: 'user_role',
      resourceId: memberUserId,
      details: {
        targetUserId: memberUserId,
        previousRoles,
        roleName: role.name,
        roleCode: role.code,
      },
    });

    return { message: `Member role updated to ${role.name}` };
  }

  async removeMember(
    organisationId: string,
    memberUserId: string,
    actorId: string,
  ) {
    // Prevent removing oneself if sole owner
    if (memberUserId === actorId) {
      const ownerRole = await this.prisma.role.findFirst({
        where: { code: RoleCode.ORG_OWNER },
      });
      if (ownerRole) {
        const ownerCount = await this.prisma.userRole.count({
          where: { organisationId, roleId: ownerRole.id },
        });
        if (ownerCount <= 1) {
          throw new BadRequestException('Cannot remove the sole owner of the organisation');
        }
      }
    }

    await this.prisma.$transaction([
      this.prisma.organisationMember.delete({
        where: {
          organisationId_userId: {
            organisationId,
            userId: memberUserId,
          },
        },
      }),
      this.prisma.userRole.deleteMany({
        where: { organisationId, userId: memberUserId },
      }),
    ]);

    await this.auditService.log({
      organisationId,
      userId: actorId,
      action: 'member.removed',
      resource: 'organisation_member',
      resourceId: memberUserId,
    });

    return { message: 'Member removed from organisation' };
  }
}

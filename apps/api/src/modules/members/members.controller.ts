import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { MembersService } from './members.service';
import { InviteMemberDto } from './dto/invite-member.dto';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PermissionCode } from '@flowreach/shared';

@ApiTags('Organisation Members')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard, PermissionsGuard)
@Controller('organisations/:orgId/members')
export class MembersController {
  constructor(private readonly membersService: MembersService) {}

  @Get()
  @Permissions(PermissionCode.MEMBERS_READ)
  @ApiOperation({ summary: 'List all members of the organisation' })
  async listMembers(@Param('orgId') organisationId: string) {
    return this.membersService.listMembers(organisationId);
  }

  @Post('invite')
  @HttpCode(HttpStatus.CREATED)
  @Permissions(PermissionCode.MEMBERS_INVITE)
  @ApiOperation({ summary: 'Invite a new member to the organisation via email' })
  async inviteMember(
    @Param('orgId') organisationId: string,
    @CurrentUser('id') inviterId: string,
    @Body() dto: InviteMemberDto,
  ) {
    return this.membersService.inviteMember(organisationId, inviterId, dto);
  }

  @Get('invitations')
  @Permissions(PermissionCode.MEMBERS_READ)
  @ApiOperation({ summary: 'List pending invitations for the organisation' })
  async listInvitations(@Param('orgId') organisationId: string) {
    return this.membersService.listInvitations(organisationId);
  }

  @Delete('invitations/:invId')
  @Permissions(PermissionCode.MEMBERS_INVITE)
  @ApiOperation({ summary: 'Cancel an active invitation' })
  async cancelInvitation(
    @Param('orgId') organisationId: string,
    @Param('invId') invitationId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.membersService.cancelInvitation(organisationId, invitationId, userId);
  }

  @Patch(':userId/role')
  @Permissions(PermissionCode.MEMBERS_UPDATE)
  @ApiOperation({ summary: 'Update a member role within the organisation' })
  async updateMemberRole(
    @Param('orgId') organisationId: string,
    @Param('userId') memberUserId: string,
    @CurrentUser('id') actorId: string,
    @Body() dto: UpdateMemberRoleDto,
  ) {
    return this.membersService.updateMemberRole(
      organisationId,
      memberUserId,
      dto.roleId,
      actorId,
    );
  }

  @Delete(':userId')
  @Permissions(PermissionCode.MEMBERS_DELETE)
  @ApiOperation({ summary: 'Remove a member from the organisation' })
  async removeMember(
    @Param('orgId') organisationId: string,
    @Param('userId') memberUserId: string,
    @CurrentUser('id') actorId: string,
  ) {
    return this.membersService.removeMember(organisationId, memberUserId, actorId);
  }
}

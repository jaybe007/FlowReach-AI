import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { TasksService } from './tasks.service';
import { CreateSalesTaskDto } from '../dto/crm.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { PermissionCode } from '@flowreach/shared';

@ApiTags('CRM Tasks & Follow-ups')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('crm/tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_READ)
  @ApiOperation({ summary: 'List sales tasks and follow-up activities' })
  @ApiQuery({ name: 'assignedUserId', required: false })
  @ApiQuery({ name: 'leadId', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'taskType', required: false })
  async findAll(
    @CurrentTenant() organisationId: string,
    @Query('assignedUserId') assignedUserId?: string,
    @Query('leadId') leadId?: string,
    @Query('status') status?: string,
    @Query('taskType') taskType?: string,
  ) {
    return this.tasksService.findAll(organisationId, {
      assignedUserId,
      leadId,
      status,
      taskType,
    });
  }

  @Post()
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.TASKS_MANAGE)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create new follow-up task or reminder linked to lead' })
  async create(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateSalesTaskDto,
  ) {
    return this.tasksService.create(organisationId, userId, dto);
  }

  @Patch(':id')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.TASKS_MANAGE)
  @ApiOperation({ summary: 'Update task details or reschedule' })
  async update(
    @CurrentTenant() organisationId: string,
    @Param('id') taskId: string,
    @Body() dto: Partial<CreateSalesTaskDto>,
  ) {
    return this.tasksService.update(organisationId, taskId, dto);
  }

  @Post(':id/complete')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.TASKS_MANAGE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark task as completed' })
  async markCompleted(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') taskId: string,
  ) {
    return this.tasksService.markCompleted(organisationId, userId, taskId);
  }

  @Delete(':id')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.TASKS_MANAGE)
  @ApiOperation({ summary: 'Delete a task' })
  async delete(
    @CurrentTenant() organisationId: string,
    @Param('id') taskId: string,
  ) {
    return this.tasksService.delete(organisationId, taskId);
  }
}

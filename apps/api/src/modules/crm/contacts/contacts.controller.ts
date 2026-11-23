import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ContactsService } from './contacts.service';
import { CreateLeadContactDto } from '../dto/crm.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { PermissionCode } from '@flowreach/shared';

@ApiTags('CRM Contacts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('crm')
export class ContactsController {
  constructor(private readonly contactsService: ContactsService) {}

  @Get('leads/:leadId/contacts')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_READ)
  @ApiOperation({ summary: 'List all contacts associated with a lead' })
  async findAll(
    @CurrentTenant() organisationId: string,
    @Param('leadId') leadId: string,
  ) {
    return this.contactsService.findAllForLead(organisationId, leadId);
  }

  @Post('leads/:leadId/contacts')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_WRITE)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a new contact to a lead' })
  async create(
    @CurrentTenant() organisationId: string,
    @Param('leadId') leadId: string,
    @Body() dto: CreateLeadContactDto,
  ) {
    return this.contactsService.create(organisationId, leadId, dto);
  }

  @Patch('contacts/:id')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_WRITE)
  @ApiOperation({ summary: 'Update contact details' })
  async update(
    @CurrentTenant() organisationId: string,
    @Param('id') contactId: string,
    @Body() dto: Partial<CreateLeadContactDto>,
  ) {
    return this.contactsService.update(organisationId, contactId, dto);
  }

  @Delete('contacts/:id')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_WRITE)
  @ApiOperation({ summary: 'Remove a contact' })
  async delete(
    @CurrentTenant() organisationId: string,
    @Param('id') contactId: string,
  ) {
    return this.contactsService.delete(organisationId, contactId);
  }
}

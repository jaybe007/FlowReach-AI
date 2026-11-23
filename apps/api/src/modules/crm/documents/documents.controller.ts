import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { DocumentsService } from './documents.service';
import { UploadDocumentDto } from '../dto/crm.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { PermissionCode } from '@flowreach/shared';

@ApiTags('CRM Sales Documents')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('crm/leads/:leadId/documents')
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post()
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_WRITE)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Attach sales proposal, quote, or document to lead' })
  async attachDocument(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('leadId') leadId: string,
    @Body() dto: UploadDocumentDto,
  ) {
    return this.documentsService.attachDocument(organisationId, userId, leadId, dto);
  }

  @Get()
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_READ)
  @ApiOperation({ summary: 'List all attached documents for a lead' })
  async listDocuments(
    @CurrentTenant() organisationId: string,
    @Param('leadId') leadId: string,
  ) {
    return this.documentsService.listDocuments(organisationId, leadId);
  }

  @Delete(':documentId')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_WRITE)
  @ApiOperation({ summary: 'Delete an attached sales document' })
  async deleteDocument(
    @CurrentTenant() organisationId: string,
    @Param('leadId') leadId: string,
    @Param('documentId') documentId: string,
  ) {
    return this.documentsService.deleteDocument(organisationId, leadId, documentId);
  }
}

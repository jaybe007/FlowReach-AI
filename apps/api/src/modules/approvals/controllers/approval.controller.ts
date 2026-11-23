import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ApprovalService } from '../services/approval.service';
import { ReviewApprovalDto } from '../dto/approval.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('approvals')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('approvals')
export class ApprovalController {
  constructor(private readonly approvalService: ApprovalService) {}

  @Get()
  @ApiOperation({ summary: 'List pending human approval requests' })
  async getPending(@CurrentTenant() tenant: { id: string }) {
    const approvals = await this.approvalService.getPendingApprovals(tenant.id);
    return { approvals, count: approvals.length };
  }

  @Get('history')
  @ApiOperation({ summary: 'List approval resolution history' })
  async getHistory(@CurrentTenant() tenant: { id: string }) {
    const history = await this.approvalService.getApprovalHistory(tenant.id);
    return { history, count: history.length };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get details of an approval request' })
  async getOne(
    @CurrentTenant() tenant: { id: string },
    @Param('id') id: string,
  ) {
    const approval = await this.approvalService.getApprovalById(tenant.id, id);
    return { approval };
  }

  @Post(':id/approve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Approve a pending action' })
  async approve(
    @CurrentTenant() tenant: { id: string },
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() dto: ReviewApprovalDto,
  ) {
    const approval = await this.approvalService.approve(tenant.id, user.id, id, dto);
    return { message: 'Action approved successfully', approval };
  }

  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reject a pending action' })
  async reject(
    @CurrentTenant() tenant: { id: string },
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() dto: ReviewApprovalDto,
  ) {
    const approval = await this.approvalService.reject(tenant.id, user.id, id, dto.notes);
    return { message: 'Action rejected', approval };
  }
}

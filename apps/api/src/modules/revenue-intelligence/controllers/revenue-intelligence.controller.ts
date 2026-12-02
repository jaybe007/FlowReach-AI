// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 11: REVENUE INTELLIGENCE & REPORTING CONTROLLER
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PermissionCode } from '@flowreach/shared';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import {
  ComputeDailySnapshotDto,
  GenerateFinancialExportDto,
  PostBalancedJournalDto,
} from '../dto/revenue-intelligence.dto';
import { FinancialLedgerService } from '../services/financial-ledger.service';
import { FinancialReportExportService } from '../services/financial-report-export.service';
import { RevenueIntelligenceService } from '../services/revenue-intelligence.service';

export interface PlatformAdminUser {
  id: string;
  isSuperAdmin?: boolean;
}

@ApiTags('Revenue Intelligence & Financial Reporting')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('api/v1/admin/revenue-intelligence')
export class RevenueIntelligenceController {
  constructor(
    private readonly revenueService: RevenueIntelligenceService,
    private readonly ledgerService: FinancialLedgerService,
    private readonly exportService: FinancialReportExportService,
  ) {}

  private assertSuperAdmin(user?: PlatformAdminUser): void {
    if (!user || !user.isSuperAdmin) {
      throw new ForbiddenException(
        'Cloud Current platform super-administrator privileges are strictly required for Revenue Intelligence & General Ledger operations.',
      );
    }
  }

  @Get('overview')
  @Permissions(PermissionCode.REVENUE_INTEL_READ)
  @ApiOperation({ summary: 'Get real-time SaaS MRR, ARR, NRR, GRR, LTV & Gross Margin overview' })
  async getOverview(
    @CurrentUser() user: PlatformAdminUser,
    @Query('currency') currency?: string,
  ) {
    this.assertSuperAdmin(user);
    return this.revenueService.getOverview(currency);
  }

  @Get('snapshots')
  @Permissions(PermissionCode.REVENUE_INTEL_READ)
  @ApiOperation({ summary: 'List historical daily revenue intelligence snapshots' })
  async listSnapshots(
    @CurrentUser() user: PlatformAdminUser,
    @Query('currency') currency?: string,
    @Query('days') days?: string,
  ) {
    this.assertSuperAdmin(user);
    return this.revenueService.listDailySnapshots(currency, days ? Number(days) : undefined);
  }

  @Post('snapshots/compute')
  @Permissions(PermissionCode.REVENUE_INTEL_SNAPSHOTS_MANAGE)
  @ApiOperation({ summary: 'Compute and upsert a daily revenue intelligence snapshot' })
  async computeSnapshot(
    @CurrentUser() user: PlatformAdminUser,
    @Body() dto: ComputeDailySnapshotDto,
  ) {
    this.assertSuperAdmin(user);
    return this.revenueService.computeDailySnapshot(dto);
  }

  @Get('cohorts')
  @Permissions(PermissionCode.REVENUE_INTEL_READ)
  @ApiOperation({ summary: 'Compute monthly cohort logo & net dollar retention matrix' })
  async getCohorts(
    @CurrentUser() user: PlatformAdminUser,
    @Query('currency') currency?: string,
    @Query('months') months?: string,
  ) {
    this.assertSuperAdmin(user);
    return this.revenueService.getCohortRetention(currency, months ? Number(months) : undefined);
  }

  @Get('revenue-recognition')
  @Permissions(PermissionCode.REVENUE_INTEL_READ)
  @ApiOperation({ summary: 'Compute recognized vs deferred GAAP/IFRS revenue schedule' })
  async getRevenueRecognition(
    @CurrentUser() user: PlatformAdminUser,
    @Query('currency') currency?: string,
    @Query('months') months?: string,
  ) {
    this.assertSuperAdmin(user);
    return this.revenueService.getRevenueRecognitionSchedule(
      currency,
      months ? Number(months) : undefined,
    );
  }

  @Get('ledger/entries')
  @Permissions(PermissionCode.REVENUE_INTEL_LEDGER_READ)
  @ApiOperation({ summary: 'List double-entry general ledger journal lines' })
  async listLedgerEntries(
    @CurrentUser() user: PlatformAdminUser,
    @Query('fiscalPeriod') fiscalPeriod?: string,
    @Query('accountCode') accountCode?: string,
    @Query('currency') currency?: string,
    @Query('referenceType') referenceType?: string,
    @Query('organisationId') organisationId?: string,
    @Query('limit') limit?: string,
  ) {
    this.assertSuperAdmin(user);
    return this.ledgerService.listEntries({
      fiscalPeriod,
      accountCode,
      currency,
      referenceType,
      organisationId,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get('ledger/trial-balance')
  @Permissions(PermissionCode.REVENUE_INTEL_LEDGER_READ)
  @ApiOperation({ summary: 'Aggregate Chart-of-Accounts Trial Balance and verify zero imbalance' })
  async getTrialBalance(
    @CurrentUser() user: PlatformAdminUser,
    @Query('fiscalPeriod') fiscalPeriod?: string,
    @Query('currency') currency?: string,
  ) {
    this.assertSuperAdmin(user);
    return this.ledgerService.getTrialBalance({ fiscalPeriod, currency });
  }

  @Post('ledger/journals')
  @Permissions(PermissionCode.REVENUE_INTEL_LEDGER_POST)
  @ApiOperation({ summary: 'Post a manual strictly balanced double-entry journal batch' })
  async postBalancedJournal(
    @CurrentUser() user: PlatformAdminUser,
    @Body() dto: PostBalancedJournalDto,
  ) {
    this.assertSuperAdmin(user);
    return this.ledgerService.postBalancedJournal(dto, user.id);
  }

  @Post('ledger/post-invoice/:invoiceId')
  @Permissions(PermissionCode.REVENUE_INTEL_LEDGER_POST)
  @ApiOperation({ summary: 'Idempotently post a SaaS invoice into the double-entry ledger' })
  async postInvoiceToLedger(
    @CurrentUser() user: PlatformAdminUser,
    @Param('invoiceId') invoiceId: string,
  ) {
    this.assertSuperAdmin(user);
    return this.ledgerService.postInvoiceToLedger(invoiceId, user.id);
  }

  @Post('ledger/batches/:journalBatchId/reconcile')
  @Permissions(PermissionCode.REVENUE_INTEL_LEDGER_POST)
  @ApiOperation({ summary: 'Verify balance and reconcile a general ledger journal batch' })
  async reconcileBatch(
    @CurrentUser() user: PlatformAdminUser,
    @Param('journalBatchId') journalBatchId: string,
  ) {
    this.assertSuperAdmin(user);
    return this.ledgerService.reconcileBatch(journalBatchId);
  }

  @Get('exports')
  @Permissions(PermissionCode.REVENUE_INTEL_READ)
  @ApiOperation({ summary: 'List audited executive financial report export history' })
  async listExports(
    @CurrentUser() user: PlatformAdminUser,
    @Query('limit') limit?: string,
  ) {
    this.assertSuperAdmin(user);
    return this.exportService.listExports(limit ? Number(limit) : undefined);
  }

  @Post('exports')
  @Permissions(PermissionCode.REVENUE_INTEL_EXPORT)
  @ApiOperation({ summary: 'Generate SHA-256 checksummed JSON/CSV financial report export' })
  async generateExport(
    @CurrentUser() user: PlatformAdminUser,
    @Body() dto: GenerateFinancialExportDto,
  ) {
    this.assertSuperAdmin(user);
    return this.exportService.generateExport(dto, user.id);
  }
}

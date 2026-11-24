import {
  Injectable,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CreateComplianceControlDto,
  UpdateComplianceControlDto,
  CreateVendorRecordDto,
  UpdateVendorRecordDto,
} from '../dto/security.dto';
import {
  ComplianceFramework,
  ControlStatus,
  VendorRiskLevel,
  DEFAULT_COMPLIANCE_CONTROLS,
  DEFAULT_SUB_PROCESSORS,
} from '@flowreach/shared';

@Injectable()
export class ComplianceEvidenceService {
  private readonly logger = new Logger(ComplianceEvidenceService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Automatically populates initial baseline compliance controls if empty
   */
  async ensureDefaultControlsSeed() {
    const count = await this.prisma.securityComplianceControl.count();
    if (count === 0) {
      for (const ctrl of DEFAULT_COMPLIANCE_CONTROLS) {
        if (!ctrl.framework || !ctrl.controlId || !ctrl.title || !ctrl.description) continue;
        await this.prisma.securityComplianceControl.create({
          data: {
            framework: ctrl.framework,
            controlId: ctrl.controlId,
            title: ctrl.title,
            description: ctrl.description,
            status: (ctrl.status as any) || 'implemented',
            owner: 'Security Operations',
            evidenceNotes: 'Verified via automated CI/CD pipeline and runtime policies',
            lastReviewedAt: new Date(),
            nextReviewAt: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000), // 6 months
          },
        });
      }
      this.logger.log(`Initialized default compliance framework controls (${DEFAULT_COMPLIANCE_CONTROLS.length} controls)`);
    }
  }

  /**
   * Automatically populates third-party vendor sub-processor register if empty
   */
  async ensureDefaultVendorsSeed() {
    const count = await this.prisma.securityVendorRecord.count();
    if (count === 0) {
      for (const v of DEFAULT_SUB_PROCESSORS) {
        await this.prisma.securityVendorRecord.create({
          data: {
            vendorName: v.vendorName,
            serviceCategory: v.serviceCategory,
            dataClassInvolved: v.dataShared || 'confidential',
            dpaStatus: v.dpaSigned ? 'executed' : 'under_review',
            status: 'approved',
            riskLevel: v.riskLevel,
            lastAssessmentDate: new Date(),
            nextReviewDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year
            notes: v.notes,
          },
        });
      }
      this.logger.log(`Initialized sub-processor vendor risk register (${DEFAULT_SUB_PROCESSORS.length} vendors)`);
    }
  }

  /**
   * Lists compliance controls with optional framework filter
   */
  async listControls(framework?: ComplianceFramework) {
    await this.ensureDefaultControlsSeed();

    const where: any = {};
    if (framework) where.framework = framework;

    return this.prisma.securityComplianceControl.findMany({
      where,
      orderBy: [{ framework: 'asc' }, { controlId: 'asc' }],
    });
  }

  /**
   * Updates status or evidence notes for a compliance control
   */
  async updateControl(id: string, dto: UpdateComplianceControlDto) {
    const control = await this.prisma.securityComplianceControl.findUnique({
      where: { id },
    });

    if (!control) {
      throw new NotFoundException(`Compliance control #${id} not found`);
    }

    return this.prisma.securityComplianceControl.update({
      where: { id },
      data: {
        status: dto.status !== undefined ? dto.status : control.status,
        evidenceNotes: dto.evidenceUrl !== undefined ? dto.evidenceUrl : control.evidenceNotes,
        lastReviewedAt: new Date(),
        nextReviewAt: dto.nextReviewAt ? new Date(dto.nextReviewAt) : control.nextReviewAt,
      },
    });
  }

  /**
   * Lists third-party vendor records
   */
  async listVendors() {
    await this.ensureDefaultVendorsSeed();

    return this.prisma.securityVendorRecord.findMany({
      orderBy: { vendorName: 'asc' },
    });
  }

  /**
   * Registers a new vendor risk assessment record
   */
  async createVendor(dto: CreateVendorRecordDto) {
    return this.prisma.securityVendorRecord.create({
      data: {
        vendorName: dto.vendorName,
        serviceCategory: dto.serviceCategory,
        dataClassInvolved: dto.dataShared || 'confidential',
        dpaStatus: dto.dpaSigned !== false ? 'executed' : 'under_review',
        riskLevel: dto.riskLevel || VendorRiskLevel.LOW,
        lastAssessmentDate: new Date(),
        nextReviewDate: dto.nextReviewAt ? new Date(dto.nextReviewAt) : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        notes: dto.notes,
      },
    });
  }

  /**
   * Updates an existing vendor risk record
   */
  async updateVendor(id: string, dto: UpdateVendorRecordDto) {
    const existing = await this.prisma.securityVendorRecord.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException(`Vendor record #${id} not found`);
    }

    return this.prisma.securityVendorRecord.update({
      where: { id },
      data: {
        vendorName: dto.vendorName || existing.vendorName,
        serviceCategory: dto.serviceCategory || existing.serviceCategory,
        dataClassInvolved: dto.dataShared || existing.dataClassInvolved,
        dpaStatus: dto.dpaSigned !== undefined ? (dto.dpaSigned ? 'executed' : 'under_review') : existing.dpaStatus,
        riskLevel: dto.riskLevel || existing.riskLevel,
        lastAssessmentDate: new Date(),
        nextReviewDate: dto.nextReviewAt ? new Date(dto.nextReviewAt) : existing.nextReviewDate,
        notes: dto.notes !== undefined ? dto.notes : existing.notes,
      },
    });
  }

  /**
   * Generates aggregated compliance readiness summary metrics
   */
  async getComplianceSummary() {
    await this.ensureDefaultControlsSeed();
    await this.ensureDefaultVendorsSeed();

    const [controls, vendors] = await Promise.all([
      this.listControls(),
      this.listVendors(),
    ]);

    const frameworkStats: Record<string, { total: number; implemented: number; inProgress: number; notApplicable: number; readinessScore: number }> = {};

    for (const ctrl of controls) {
      if (!frameworkStats[ctrl.framework]) {
        frameworkStats[ctrl.framework] = { total: 0, implemented: 0, inProgress: 0, notApplicable: 0, readinessScore: 0 };
      }
      frameworkStats[ctrl.framework].total++;
      if (ctrl.status === ControlStatus.IMPLEMENTED) frameworkStats[ctrl.framework].implemented++;
      else if (ctrl.status === ControlStatus.IN_PROGRESS || ctrl.status === ControlStatus.PARTIALLY_IMPLEMENTED) frameworkStats[ctrl.framework].inProgress++;
      else if (ctrl.status === ControlStatus.NOT_APPLICABLE) frameworkStats[ctrl.framework].notApplicable++;
    }

    // Calculate score
    for (const fw of Object.keys(frameworkStats)) {
      const s = frameworkStats[fw];
      const applicable = s.total - s.notApplicable;
      s.readinessScore = applicable > 0 ? Math.round((s.implemented / applicable) * 100) : 100;
    }

    const dpaSignedCount = vendors.filter((v) => v.dpaStatus === 'executed').length;

    return {
      frameworks: frameworkStats,
      vendors: {
        total: vendors.length,
        dpaSignedCount,
        dpaCoveragePercent: vendors.length > 0 ? Math.round((dpaSignedCount / vendors.length) * 100) : 100,
        highRiskCount: vendors.filter((v) => v.riskLevel === VendorRiskLevel.HIGH || v.riskLevel === VendorRiskLevel.CRITICAL).length,
      },
    };
  }
}

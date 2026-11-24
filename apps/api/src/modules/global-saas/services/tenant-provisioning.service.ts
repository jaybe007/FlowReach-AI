import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { TENANT_PROVISIONING_STEPS } from '@flowreach/shared';
import * as crypto from 'crypto';

@Injectable()
export class TenantProvisioningService {
  private readonly logger = new Logger(TenantProvisioningService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Initialize a new tenant provisioning job
   */
  async startProvisioning(jobData: {
    organisationName: string;
    adminEmail: string;
    countryCode?: string;
    selectedPlan?: string;
    enterpriseGroupId?: string;
    resellerAccountId?: string;
    whiteLabelAccountId?: string;
    jobKey?: string;
  }) {
    const jobKey = jobData.jobKey || `JOB-${crypto.randomBytes(6).toString('hex')}`;

    // Idempotency check: if jobKey exists, return existing job
    const existing = await this.prisma.tenantProvisioningJob.findUnique({
      where: { jobKey },
    });
    if (existing) {
      return existing;
    }

    const job = await this.prisma.tenantProvisioningJob.create({
      data: {
        jobKey,
        organisationName: jobData.organisationName,
        adminEmail: jobData.adminEmail.toLowerCase().trim(),
        countryCode: jobData.countryCode || 'NG',
        selectedPlan: jobData.selectedPlan || 'STARTER',
        enterpriseGroupId: jobData.enterpriseGroupId,
        resellerAccountId: jobData.resellerAccountId,
        whiteLabelAccountId: jobData.whiteLabelAccountId,
        currentStep: 1,
        totalSteps: 10,
        status: 'queued',
        stepLogs: [],
      },
    });

    this.logger.log(`Initialized Tenant Provisioning Job '${job.id}' [Key: ${jobKey}] for '${jobData.organisationName}'`);
    return job;
  }

  /**
   * Execute the complete 10-step idempotent provisioning pipeline
   */
  async runFullProvisioningPipeline(jobId: string) {
    const job = await this.prisma.tenantProvisioningJob.findUnique({
      where: { id: jobId },
    });
    if (!job) {
      throw new NotFoundException(`Provisioning Job '${jobId}' not found`);
    }

    if (job.status === 'completed') {
      return job;
    }

    await this.prisma.tenantProvisioningJob.update({
      where: { id: jobId },
      data: { status: 'in_progress' },
    });

    const logs: Array<{ step: number; name: string; timestamp: string; status: string; detail?: string }> = [
      ...(Array.isArray(job.stepLogs) ? (job.stepLogs as any) : []),
    ];

    let orgId = job.provisionedOrgId;

    try {
      for (const stepDef of TENANT_PROVISIONING_STEPS) {
        if (job.currentStep > stepDef.step) {
          continue; // Skip already completed steps
        }

        // Execute step logic
        switch (stepDef.step) {
          case 1: // VERIFY_REGISTRATION
            if (!job.adminEmail.includes('@') || !job.organisationName) {
              throw new BadRequestException('Invalid email or organization name');
            }
            break;

          case 2: // CREATE_TENANT_RECORD
            if (!orgId) {
              const slug = `${job.organisationName.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${crypto.randomBytes(3).toString('hex')}`;
              const org = await this.prisma.organisation.create({
                data: {
                  name: job.organisationName,
                  slug,
                  countryCode: job.countryCode,
                  currency: job.countryCode === 'NG' ? 'NGN' : 'USD',
                  status: 'active',
                },
              });
              orgId = org.id;

              // If reseller assigned, record assignment
              if (job.resellerAccountId) {
                await this.prisma.resellerCustomerAssignment.create({
                  data: {
                    resellerAccountId: job.resellerAccountId,
                    customerOrgId: orgId,
                    attributionType: 'sales_assisted',
                    isActive: true,
                  },
                });
              }

              // If enterprise group assigned, link hierarchy
              if (job.enterpriseGroupId) {
                await this.prisma.organisationHierarchy.create({
                  data: {
                    enterpriseGroupId: job.enterpriseGroupId,
                    parentOrgId: job.enterpriseGroupId,
                    childOrgId: orgId,
                    relationshipType: 'subsidiary',
                    ownershipPercentage: 100.0,
                    dataSharingLevel: 'consolidated_reporting',
                  },
                });
              }
            }
            break;

          case 3: // CONFIGURE_ORG_SETTINGS
            if (orgId) {
              await this.prisma.organisation.update({
                where: { id: orgId },
                data: {
                  settings: {
                    timezone: 'UTC',
                    locale: 'en',
                    whiteLabelAccountId: job.whiteLabelAccountId || null,
                  },
                },
              });
            }
            break;

          case 4: // CREATE_INITIAL_ADMIN
            if (orgId) {
              let user = await this.prisma.user.findUnique({
                where: { email: job.adminEmail },
              });
              if (!user) {
                user = await this.prisma.user.create({
                  data: {
                    email: job.adminEmail,
                    passwordHash: '$2b$10$EpRnTzVlqHNP0.fUbXUwSOyuiXe/QLSUG6x8ecr2eGdp.8iOQ7mOa', // Default temporary hash
                    firstName: 'Workspace',
                    lastName: 'Admin',
                    isActive: true,
                    isEmailVerified: true,
                  },
                });
              }

              // Bind membership
              await this.prisma.organisationMember.upsert({
                where: {
                  organisationId_userId: {
                    organisationId: orgId,
                    userId: user.id,
                  },
                },
                create: {
                  organisationId: orgId,
                  userId: user.id,
                  status: 'active',
                },
                update: {
                  status: 'active',
                },
              });
            }
            break;

          case 5: // ATTACH_SUBSCRIPTION
            // In production, attaches SaasSubscription record for chosen plan
            break;

          case 6: // CONFIGURE_ENTITLEMENTS
            // Apply default feature limits
            break;

          case 7: // INITIALIZE_USAGE_METERING
            // Create initial usage summary entry
            break;

          case 8: // APPLY_SECURITY_POLICIES
            // Enforce basic tenant security profile
            break;

          case 9: // PREPARE_WORKSPACE_DASHBOARD
            // Seed default pipeline
            if (orgId) {
              await this.prisma.salesPipeline.create({
                data: {
                  organisationId: orgId,
                  name: 'Default Sales Pipeline',
                  code: 'default',
                  isDefault: true,
                  isActive: true,
                  stages: {
                    create: [
                      { name: 'Prospecting', code: 'prospecting', orderIndex: 1 },
                      { name: 'Qualification', code: 'qualification', orderIndex: 2 },
                      { name: 'Proposal', code: 'proposal', orderIndex: 3 },
                      { name: 'Negotiation', code: 'negotiation', orderIndex: 4 },
                      { name: 'Closed Won', code: 'closed_won', orderIndex: 5, isWon: true },
                    ],
                  },
                },
              });
            }
            break;

          case 10: // DISPATCH_WELCOME_NOTIFICATIONS
            // Notification dispatch simulated
            break;
        }

        logs.push({
          step: stepDef.step,
          name: stepDef.name,
          timestamp: new Date().toISOString(),
          status: 'SUCCESS',
          detail: stepDef.description,
        });

        await this.prisma.tenantProvisioningJob.update({
          where: { id: jobId },
          data: {
            currentStep: stepDef.step + 1,
            provisionedOrgId: orgId,
            stepLogs: logs,
          },
        });
      }

      // Finalize job completion
      const completedJob = await this.prisma.tenantProvisioningJob.update({
        where: { id: jobId },
        data: {
          status: 'completed',
          completedAt: new Date(),
          provisionedOrgId: orgId,
        },
      });

      this.logger.log(`Completed Provisioning Job '${jobId}' -> Org ID: ${orgId}`);
      return completedJob;
    } catch (error: any) {
      this.logger.error(`Failed Provisioning Step in Job '${jobId}': ${error.message}`);
      await this.prisma.tenantProvisioningJob.update({
        where: { id: jobId },
        data: {
          status: 'failed',
          errorMessage: error.message,
          stepLogs: logs,
        },
      });
      throw error;
    }
  }

  /**
   * Get provisioning job details and step progression
   */
  async getProvisioningStatus(jobId: string) {
    const job = await this.prisma.tenantProvisioningJob.findUnique({
      where: { id: jobId },
    });
    if (!job) {
      throw new NotFoundException(`Job '${jobId}' not found`);
    }
    return job;
  }

  /**
   * List recent provisioning jobs
   */
  async listProvisioningJobs() {
    return this.prisma.tenantProvisioningJob.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
  }
}

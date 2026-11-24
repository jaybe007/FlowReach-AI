import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  IntegrationGovernancePolicyDto,
  IntegrationApprovalRequestDto,
  DeveloperPartnerProfileDto,
  DeveloperAppSubmissionDto,
} from '@flowreach/shared';

@Injectable()
export class IntegrationGovernanceService {
  private readonly logger = new Logger(IntegrationGovernanceService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Retrieve organisation integration governance policy.
   */
  async getPolicy(organisationId: string): Promise<IntegrationGovernancePolicyDto> {
    let policy = await this.prisma.integrationGovernancePolicy.findUnique({
      where: { organisationId },
    });

    if (!policy) {
      policy = await this.prisma.integrationGovernancePolicy.create({
        data: {
          organisationId,
          isAllowlistStrict: false,
          allowedProviderKeys: [],
          restrictedScopes: [],
          requiresAdminApproval: true,
          maxConnectionsPerOrg: 50,
          autoCredentialRotationDays: 90,
        },
      });
    }

    return {
      id: policy.id,
      organisationId: policy.organisationId,
      isAllowlistStrict: policy.isAllowlistStrict,
      allowedProviderKeys: policy.allowedProviderKeys as string[],
      restrictedScopes: policy.restrictedScopes as string[],
      requiresAdminApproval: policy.requiresAdminApproval,
      maxConnectionsPerOrg: policy.maxConnectionsPerOrg,
      autoCredentialRotationDays: policy.autoCredentialRotationDays,
    };
  }

  /**
   * Update organisation integration governance policy.
   */
  async updatePolicy(organisationId: string, updates: Partial<IntegrationGovernancePolicyDto>): Promise<IntegrationGovernancePolicyDto> {
    const policy = await this.prisma.integrationGovernancePolicy.upsert({
      where: { organisationId },
      create: {
        organisationId,
        isAllowlistStrict: updates.isAllowlistStrict ?? false,
        allowedProviderKeys: updates.allowedProviderKeys || [],
        restrictedScopes: updates.restrictedScopes || [],
        requiresAdminApproval: updates.requiresAdminApproval ?? true,
        maxConnectionsPerOrg: updates.maxConnectionsPerOrg ?? 50,
        autoCredentialRotationDays: updates.autoCredentialRotationDays ?? 90,
      },
      update: {
        isAllowlistStrict: updates.isAllowlistStrict,
        allowedProviderKeys: updates.allowedProviderKeys,
        restrictedScopes: updates.restrictedScopes,
        requiresAdminApproval: updates.requiresAdminApproval,
        maxConnectionsPerOrg: updates.maxConnectionsPerOrg,
        autoCredentialRotationDays: updates.autoCredentialRotationDays,
      },
    });

    return {
      id: policy.id,
      organisationId: policy.organisationId,
      isAllowlistStrict: policy.isAllowlistStrict,
      allowedProviderKeys: policy.allowedProviderKeys as string[],
      restrictedScopes: policy.restrictedScopes as string[],
      requiresAdminApproval: policy.requiresAdminApproval,
      maxConnectionsPerOrg: policy.maxConnectionsPerOrg,
      autoCredentialRotationDays: policy.autoCredentialRotationDays,
    };
  }

  /**
   * Submit an employee integration connection approval request.
   */
  async submitApprovalRequest(
    organisationId: string,
    userId: string,
    data: {
      providerKey: string;
      businessJustification: string;
      requestedScopes?: string[];
    },
  ): Promise<IntegrationApprovalRequestDto> {
    const request = await this.prisma.integrationApprovalRequest.create({
      data: {
        organisationId,
        providerKey: data.providerKey,
        requestedByUserId: userId,
        businessJustification: data.businessJustification,
        requestedScopes: data.requestedScopes || [],
        status: 'pending',
      },
    });

    return {
      id: request.id,
      organisationId: request.organisationId,
      providerKey: request.providerKey,
      requestedByUserId: request.requestedByUserId,
      businessJustification: request.businessJustification,
      requestedScopes: request.requestedScopes as string[],
      status: request.status as any,
      createdAt: request.createdAt.toISOString(),
    };
  }

  /**
   * Review (approve or reject) an integration approval request.
   */
  async reviewApprovalRequest(
    organisationId: string,
    requestId: string,
    reviewerId: string,
    status: 'approved' | 'rejected',
    notes?: string,
  ): Promise<IntegrationApprovalRequestDto> {
    const request = await this.prisma.integrationApprovalRequest.findFirst({
      where: { id: requestId, organisationId },
    });

    if (!request) {
      throw new NotFoundException(`Approval request ${requestId} not found.`);
    }

    const updated = await this.prisma.integrationApprovalRequest.update({
      where: { id: request.id },
      data: {
        status,
        reviewedByUserId: reviewerId,
        reviewNotes: notes,
        reviewedAt: new Date(),
      },
    });

    return {
      id: updated.id,
      organisationId: updated.organisationId,
      providerKey: updated.providerKey,
      requestedByUserId: updated.requestedByUserId,
      businessJustification: updated.businessJustification,
      requestedScopes: updated.requestedScopes as string[],
      status: updated.status as any,
      reviewedByUserId: updated.reviewedByUserId || undefined,
      reviewNotes: updated.reviewNotes || undefined,
      reviewedAt: updated.reviewedAt ? updated.reviewedAt.toISOString() : undefined,
      createdAt: updated.createdAt.toISOString(),
    };
  }

  /**
   * Register a third-party developer partner profile.
   */
  async registerDeveloperProfile(
    organisationId: string,
    data: {
      developerName: string;
      companyName?: string;
      websiteUrl?: string;
      supportEmail: string;
    },
  ): Promise<DeveloperPartnerProfileDto> {
    const sandboxPrefix = 'dev_sbx_' + crypto.randomBytes(6).toString('hex');

    const profile = await this.prisma.developerPartnerProfile.upsert({
      where: { organisationId },
      create: {
        organisationId,
        developerName: data.developerName,
        companyName: data.companyName,
        websiteUrl: data.websiteUrl,
        supportEmail: data.supportEmail,
        sandboxApiKeyPrefix: sandboxPrefix,
      },
      update: {
        developerName: data.developerName,
        companyName: data.companyName,
        websiteUrl: data.websiteUrl,
        supportEmail: data.supportEmail,
      },
    });

    return {
      id: profile.id,
      organisationId: profile.organisationId,
      developerName: profile.developerName,
      companyName: profile.companyName || undefined,
      websiteUrl: profile.websiteUrl || undefined,
      supportEmail: profile.supportEmail,
      isVerifiedPartner: profile.isVerifiedPartner,
      partnerTier: profile.partnerTier as any,
      sandboxApiKeyPrefix: profile.sandboxApiKeyPrefix,
      createdAt: profile.createdAt.toISOString(),
    };
  }

  /**
   * Submit an app for marketplace review.
   */
  async submitApp(
    profileId: string,
    data: {
      appKey: string;
      displayName: string;
      category: string;
      shortDescription: string;
      fullDescription: string;
      manifestConfig: Record<string, any>;
      version: string;
      releaseNotes: string;
    },
  ): Promise<DeveloperAppSubmissionDto> {
    const submission = await this.prisma.developerAppSubmission.create({
      data: {
        developerProfileId: profileId,
        appKey: data.appKey,
        displayName: data.displayName,
        category: data.category,
        shortDescription: data.shortDescription,
        fullDescription: data.fullDescription,
        manifestConfig: data.manifestConfig,
        submissionStatus: 'submitted',
        versions: {
          create: {
            versionNumber: data.version,
            releaseNotes: data.releaseNotes,
          },
        },
      },
    });

    return {
      id: submission.id,
      developerProfileId: submission.developerProfileId,
      appKey: submission.appKey,
      displayName: submission.displayName,
      category: submission.category as any,
      shortDescription: submission.shortDescription,
      fullDescription: submission.fullDescription,
      manifestConfig: submission.manifestConfig as Record<string, any>,
      submissionStatus: submission.submissionStatus as any,
      submittedAt: submission.submittedAt.toISOString(),
    };
  }
}

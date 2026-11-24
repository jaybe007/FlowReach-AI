import { Test, TestingModule } from '@nestjs/testing';
import { DeploymentManagerService } from './deployment-manager.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ReleaseStatus, DeploymentStatus } from '@flowreach/shared';

describe('DeploymentManagerService', () => {
  let service: DeploymentManagerService;

  const mockPrisma = {
    deploymentEnvironment: {
      upsert: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
    },
    deploymentRelease: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
    },
    deploymentRecord: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
    },
    deploymentHealthCheck: {
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DeploymentManagerService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<DeploymentManagerService>(DeploymentManagerService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createRelease', () => {
    it('should create a new release draft', async () => {
      mockPrisma.deploymentRelease.findUnique.mockResolvedValue(null);
      mockPrisma.deploymentRelease.create.mockResolvedValue({
        id: 'rel-1',
        version: 'v1.1.0',
        commitSha: 'abc1234',
        status: ReleaseStatus.DRAFT,
      });

      const release = await service.createRelease({
        version: 'v1.1.0',
        commitSha: 'abc1234',
        releaseNotes: 'Performance optimization',
      });

      expect(release.version).toBe('v1.1.0');
      expect(release.status).toBe(ReleaseStatus.DRAFT);
    });

    it('should reject duplicate release versions', async () => {
      mockPrisma.deploymentRelease.findUnique.mockResolvedValue({ id: 'rel-1' });

      await expect(
        service.createRelease({
          version: 'v1.1.0',
          commitSha: 'abc1234',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('approveRelease', () => {
    it('should mark release as approved', async () => {
      mockPrisma.deploymentRelease.findUnique.mockResolvedValue({ id: 'rel-1', version: 'v1.1.0' });
      mockPrisma.deploymentRelease.update.mockResolvedValue({
        id: 'rel-1',
        version: 'v1.1.0',
        status: ReleaseStatus.APPROVED,
        approvedBy: 'AdminUser',
      });

      const result = await service.approveRelease('rel-1', 'AdminUser');
      expect(result.status).toBe(ReleaseStatus.APPROVED);
      expect(result.approvedBy).toBe('AdminUser');
    });
  });

  describe('triggerDeployment', () => {
    it('should block unapproved production deployment', async () => {
      mockPrisma.deploymentEnvironment.findUnique.mockResolvedValue({
        id: 'env-prod',
        slug: 'production',
        name: 'Production',
      });
      mockPrisma.deploymentRelease.findUnique.mockResolvedValue({
        id: 'rel-1',
        version: 'v1.1.0',
        status: ReleaseStatus.DRAFT,
      });

      await expect(
        service.triggerDeployment('AdminUser', {
          environmentSlug: 'production',
          releaseVersion: 'v1.1.0',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should proceed with approved production deployment', async () => {
      mockPrisma.deploymentEnvironment.findUnique.mockResolvedValue({
        id: 'env-prod',
        slug: 'production',
        name: 'Production',
      });
      mockPrisma.deploymentRelease.findUnique.mockResolvedValue({
        id: 'rel-1',
        version: 'v1.1.0',
        status: ReleaseStatus.APPROVED,
      });
      mockPrisma.deploymentRecord.create.mockResolvedValue({
        id: 'dep-1',
        status: DeploymentStatus.SUCCESS,
      });
      mockPrisma.deploymentRelease.update.mockResolvedValue({});
      mockPrisma.deploymentHealthCheck.create.mockResolvedValue({});

      const deployment = await service.triggerDeployment('AdminUser', {
        environmentSlug: 'production',
        releaseVersion: 'v1.1.0',
      });

      expect(deployment.status).toBe(DeploymentStatus.SUCCESS);
      expect(mockPrisma.deploymentRelease.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { status: ReleaseStatus.DEPLOYED },
        }),
      );
    });
  });
});

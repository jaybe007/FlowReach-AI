import { Injectable, NotFoundException, BadRequestException, ForbiddenException, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class EnterpriseHierarchyService {
  private readonly logger = new Logger(EnterpriseHierarchyService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new enterprise conglomerate holding group
   */
  async createEnterpriseGroup(
    ownerUserId: string,
    name: string,
    slug: string,
    parentOrgId?: string,
    planTier: string = 'ENTERPRISE_GROUP',
    metadata: any = {},
  ) {
    const existing = await this.prisma.enterpriseGroup.findUnique({ where: { slug } });
    if (existing) {
      throw new BadRequestException(`Enterprise group with slug '${slug}' already exists`);
    }

    const group = await this.prisma.enterpriseGroup.create({
      data: {
        name,
        slug,
        ownerUserId,
        parentOrgId,
        planTier,
        status: 'active',
        metadata,
      },
    });

    // If parentOrgId is provided, register it as root of hierarchy
    if (parentOrgId) {
      await this.prisma.organisationHierarchy.create({
        data: {
          enterpriseGroupId: group.id,
          parentOrgId,
          childOrgId: parentOrgId,
          relationshipType: 'parent',
          ownershipPercentage: new Prisma.Decimal(100.0),
          dataSharingLevel: 'consolidated_reporting',
        },
      });
    }

    this.logger.log(`Created Enterprise Group: ${group.id} (${name}) by User: ${ownerUserId}`);
    return group;
  }

  /**
   * Link an organisation as a subsidiary/branch under an enterprise group
   */
  async addSubsidiary(
    enterpriseGroupId: string,
    parentOrgId: string,
    childOrgId: string,
    relationshipType: string = 'subsidiary',
    ownershipPercentage: number = 100.0,
    dataSharingLevel: string = 'restricted',
  ) {
    const group = await this.prisma.enterpriseGroup.findUnique({
      where: { id: enterpriseGroupId },
    });
    if (!group) {
      throw new NotFoundException(`Enterprise group '${enterpriseGroupId}' not found`);
    }

    const existingHierarchy = await this.prisma.organisationHierarchy.findUnique({
      where: { childOrgId },
    });
    if (existingHierarchy) {
      throw new BadRequestException(`Organisation '${childOrgId}' is already assigned to a hierarchy`);
    }

    const hierarchy = await this.prisma.organisationHierarchy.create({
      data: {
        enterpriseGroupId,
        parentOrgId,
        childOrgId,
        relationshipType,
        ownershipPercentage: new Prisma.Decimal(ownershipPercentage),
        dataSharingLevel,
      },
    });

    this.logger.log(`Linked Subsidiary Org '${childOrgId}' to Parent '${parentOrgId}' in Group '${enterpriseGroupId}'`);
    return hierarchy;
  }

  /**
   * Create an Organisation Unit (Department, Branch, Division, Franchise)
   */
  async createOrganisationUnit(
    organisationId: string,
    unitType: string,
    name: string,
    code: string,
    countryCode: string = 'NG',
    city?: string,
    address?: string,
    managerUserId?: string,
    parentUnitId?: string,
  ) {
    const existing = await this.prisma.organisationUnit.findUnique({
      where: {
        organisationId_code: {
          organisationId,
          code,
        },
      },
    });
    if (existing) {
      throw new BadRequestException(`Unit code '${code}' already exists in organisation '${organisationId}'`);
    }

    const unit = await this.prisma.organisationUnit.create({
      data: {
        organisationId,
        parentUnitId,
        unitType,
        name,
        code,
        countryCode,
        city,
        address,
        managerUserId,
        status: 'active',
      },
    });

    if (managerUserId) {
      await this.assignUnitMembership(unit.id, managerUserId, 'unit_manager');
    }

    this.logger.log(`Created Unit '${name}' [${code}] of type '${unitType}' in Org '${organisationId}'`);
    return unit;
  }

  /**
   * Assign a user to an organisation unit with a specific role
   */
  async assignUnitMembership(unitId: string, userId: string, role: string = 'member') {
    return this.prisma.organisationUnitMembership.upsert({
      where: {
        unitId_userId: {
          unitId,
          userId,
        },
      },
      create: {
        unitId,
        userId,
        role,
      },
      update: {
        role,
      },
    });
  }

  /**
   * Fetch full enterprise group hierarchy DAG
   */
  async getEnterpriseGroupHierarchy(enterpriseGroupId: string) {
    const group = await this.prisma.enterpriseGroup.findUnique({
      where: { id: enterpriseGroupId },
      include: {
        hierarchies: true,
      },
    });
    if (!group) {
      throw new NotFoundException(`Enterprise Group '${enterpriseGroupId}' not found`);
    }
    return group;
  }

  /**
   * List organisation units for a specific tenant
   */
  async getOrganisationUnits(organisationId: string) {
    return this.prisma.organisationUnit.findMany({
      where: { organisationId },
      include: {
        memberships: true,
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  /**
   * Verify if a requesting user has legitimate cross-tenant administrative access
   */
  async verifyCrossTenantAccess(requestingUserId: string, targetOrgId: string): Promise<boolean> {
    // 1. Direct membership check
    const directMember = await this.prisma.organisationMember.findFirst({
      where: {
        organisationId: targetOrgId,
        userId: requestingUserId,
        status: 'active',
      },
    });
    if (directMember) return true;

    // 2. Enterprise Group owner/admin check
    const hierarchy = await this.prisma.organisationHierarchy.findUnique({
      where: { childOrgId: targetOrgId },
      include: {
        enterpriseGroup: true,
      },
    });

    if (hierarchy && hierarchy.enterpriseGroup.ownerUserId === requestingUserId) {
      return true;
    }

    // 3. Super admin check
    const user = await this.prisma.user.findUnique({
      where: { id: requestingUserId },
    });
    if (user && user.isSuperAdmin) {
      return true;
    }

    return false;
  }
}

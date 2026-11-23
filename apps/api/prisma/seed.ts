import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import {
  RoleCode,
  PermissionCode,
  SYSTEM_ROLE_DEFINITIONS,
} from '@flowreach/shared';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting FlowReach AI database seed...');

  // 1. Seed Permissions
  console.log('Creating system permissions...');
  const allPermissions = Object.values(PermissionCode);
  for (const permCode of allPermissions) {
    const category = permCode.split(':')[0] || 'general';
    const description = `Allows ${permCode.replace(':', ' ')} operations`;

    await prisma.permission.upsert({
      where: { code: permCode },
      update: { category, description },
      create: {
        code: permCode,
        category,
        description,
      },
    });
  }
  console.log(`✅ Seeded ${allPermissions.length} permissions.`);

  // 2. Seed System Roles & Role Permissions
  console.log('Creating default system roles...');
  for (const roleDef of Object.values(SYSTEM_ROLE_DEFINITIONS)) {
    const role = await prisma.role.upsert({
      where: {
        organisationId_code: {
          organisationId: '00000000-0000-0000-0000-000000000000', // placeholder or null handling
          code: roleDef.code,
        },
      },
      update: {
        name: roleDef.name,
        description: roleDef.description,
        isSystemRole: true,
      },
      create: {
        name: roleDef.name,
        code: roleDef.code,
        description: roleDef.description,
        isSystemRole: true,
      },
    }).catch(async () => {
      // If composite key has null organisationId, handle via findFirst / create
      let existing = await prisma.role.findFirst({
        where: { organisationId: null, code: roleDef.code },
      });
      if (!existing) {
        existing = await prisma.role.create({
          data: {
            name: roleDef.name,
            code: roleDef.code,
            description: roleDef.description,
            isSystemRole: true,
          },
        });
      }
      return existing;
    });

    // Link permissions to role
    for (const permCode of roleDef.permissions) {
      const permission = await prisma.permission.findUnique({
        where: { code: permCode },
      });
      if (permission && role) {
        await prisma.rolePermission.upsert({
          where: {
            roleId_permissionId: {
              roleId: role.id,
              permissionId: permission.id,
            },
          },
          update: {},
          create: {
            roleId: role.id,
            permissionId: permission.id,
          },
        });
      }
    }
  }
  console.log('✅ Seeded system roles and permission mappings.');

  // 3. Seed Cloud Current Super Administrator
  const superAdminEmail = process.env.SUPER_ADMIN_EMAIL || 'admin@cloudcurrent.com';
  const superAdminPassword = process.env.SUPER_ADMIN_PASSWORD || 'FlowReachSuperAdmin2026!Secure';
  const passwordHash = await bcrypt.hash(superAdminPassword, 12);

  const superAdmin = await prisma.user.upsert({
    where: { email: superAdminEmail },
    update: {
      passwordHash,
      isActive: true,
      isSuperAdmin: true,
      isEmailVerified: true,
    },
    create: {
      email: superAdminEmail,
      passwordHash,
      firstName: 'CloudCurrent',
      lastName: 'SuperAdmin',
      isActive: true,
      isSuperAdmin: true,
      isEmailVerified: true,
    },
  });
  console.log(`✅ Seeded Super Admin user: ${superAdmin.email}`);

  // 4. Seed Demo Organisation & Owner
  const demoOrgSlug = 'cloud-current-demo';
  const demoOrg = await prisma.organisation.upsert({
    where: { slug: demoOrgSlug },
    update: {
      name: 'Cloud Current International Demo',
      countryCode: 'NG',
      currency: 'USD',
      status: 'active',
    },
    create: {
      name: 'Cloud Current International Demo',
      slug: demoOrgSlug,
      countryCode: 'NG',
      currency: 'USD',
      status: 'active',
    },
  });

  // Add super admin as member of demo org
  await prisma.organisationMember.upsert({
    where: {
      organisationId_userId: {
        organisationId: demoOrg.id,
        userId: superAdmin.id,
      },
    },
    update: { status: 'active' },
    create: {
      organisationId: demoOrg.id,
      userId: superAdmin.id,
      status: 'active',
    },
  });

  // Assign ORG_OWNER role to super admin for this org
  const ownerRole = await prisma.role.findFirst({
    where: { code: RoleCode.ORG_OWNER },
  });
  if (ownerRole) {
    await prisma.userRole.upsert({
      where: {
        organisationId_userId_roleId: {
          organisationId: demoOrg.id,
          userId: superAdmin.id,
          roleId: ownerRole.id,
        },
      },
      update: {},
      create: {
        organisationId: demoOrg.id,
        userId: superAdmin.id,
        roleId: ownerRole.id,
      },
    });
  }

  console.log(`✅ Seeded Demo Organisation (${demoOrg.name}) with Owner.`);
  console.log('🎉 Database seeding complete!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

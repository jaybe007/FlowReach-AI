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
    let role = await prisma.role.findFirst({
      where: { organisationId: null, code: roleDef.code },
    });
    if (!role) {
      role = await prisma.role.create({
        data: {
          name: roleDef.name,
          code: roleDef.code,
          description: roleDef.description,
          isSystemRole: true,
        },
      });
    }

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

  // ----------------------------------------------------
  // PHASE 2 SEED: COUNTRIES & 20 BUSINESS INDUSTRIES
  // ----------------------------------------------------
  console.log('Seeding Phase 2 International Countries...');
  const countries = [
    { code: 'NG', name: 'Nigeria', currency: 'NGN', phonePrefix: '+234', lat: 9.082, lng: 8.6753 },
    { code: 'GB', name: 'United Kingdom', currency: 'GBP', phonePrefix: '+44', lat: 55.3781, lng: -3.436 },
    { code: 'US', name: 'United States', currency: 'USD', phonePrefix: '+1', lat: 37.0902, lng: -95.7129 },
    { code: 'AU', name: 'Australia', currency: 'AUD', phonePrefix: '+61', lat: -25.2744, lng: 133.7751 },
    { code: 'CA', name: 'Canada', currency: 'CAD', phonePrefix: '+1', lat: 56.1304, lng: -106.3468 },
    { code: 'DE', name: 'Germany', currency: 'EUR', phonePrefix: '+49', lat: 51.1657, lng: 10.4515 },
    { code: 'AE', name: 'United Arab Emirates', currency: 'AED', phonePrefix: '+971', lat: 23.4241, lng: 53.8478 },
    { code: 'ZA', name: 'South Africa', currency: 'ZAR', phonePrefix: '+27', lat: -30.5595, lng: 22.9375 },
  ];

  for (const c of countries) {
    await prisma.country.upsert({
      where: { code: c.code },
      update: { name: c.name, currency: c.currency, phonePrefix: c.phonePrefix, latitude: c.lat, longitude: c.lng },
      create: { code: c.code, name: c.name, currency: c.currency, phonePrefix: c.phonePrefix, latitude: c.lat, longitude: c.lng },
    });
  }
  console.log(`✅ Seeded ${countries.length} international countries.`);

  console.log('Seeding the 20 Core Business Industries...');
  const initialIndustries = [
    { code: 'AGRICULTURE', name: 'Agriculture', icon: 'Wheat', desc: 'Farming, agro-allied, livestock, machinery' },
    { code: 'AUTOMOTIVE', name: 'Automotive', icon: 'Car', desc: 'Auto sales, parts, repair, fleet services' },
    { code: 'CONSTRUCTION', name: 'Construction', icon: 'HardHat', desc: 'Civil engineering, building, contracting' },
    { code: 'EDUCATION', name: 'Education', icon: 'GraduationCap', desc: 'Schools, e-learning, training, academies' },
    { code: 'ENERGY', name: 'Energy', icon: 'Zap', desc: 'Renewable, solar, oil & gas, power utilities' },
    { code: 'FINANCIAL_SERVICES', name: 'Financial Services', icon: 'DollarSign', desc: 'Banking, fintech, investment, accounting' },
    { code: 'HEALTHCARE', name: 'Healthcare', icon: 'HeartPulse', desc: 'Hospitals, pharmaceuticals, clinics, medtech' },
    { code: 'HOSPITALITY', name: 'Hospitality', icon: 'Hotel', desc: 'Hotels, resorts, event centers, catering' },
    { code: 'INFORMATION_TECHNOLOGY', name: 'Information Technology', icon: 'Laptop', desc: 'Software, cloud, cybersecurity, SaaS' },
    { code: 'MANUFACTURING', name: 'Manufacturing', icon: 'Factory', desc: 'Industrial production, processing, assembly' },
    { code: 'MEDIA_ENTERTAINMENT', name: 'Media & Entertainment', icon: 'Film', desc: 'Broadcasting, advertising, gaming, press' },
    { code: 'PROFESSIONAL_SERVICES', name: 'Professional Services', icon: 'Briefcase', desc: 'Legal, consulting, audit, architecture' },
    { code: 'REAL_ESTATE', name: 'Real Estate', icon: 'Home', desc: 'Property development, agencies, facilities' },
    { code: 'RETAIL', name: 'Retail', icon: 'ShoppingBag', desc: 'E-commerce, consumer goods, department stores' },
    { code: 'LOGISTICS_TRANSPORTATION', name: 'Logistics & Transportation', icon: 'Truck', desc: 'Freight, courier, supply chain, shipping' },
    { code: 'TELECOMMUNICATIONS', name: 'Telecommunications', icon: 'Radio', desc: 'ISPs, mobile operators, infrastructure' },
    { code: 'TOURISM', name: 'Tourism', icon: 'Plane', desc: 'Travel agencies, tours, booking platforms' },
    { code: 'WHOLESALE_DISTRIBUTION', name: 'Wholesale & Distribution', icon: 'Package', desc: 'B2B distribution, importers, warehousing' },
    { code: 'BEAUTY_PERSONAL_CARE', name: 'Beauty & Personal Care', icon: 'Sparkles', desc: 'Cosmetics, salons, skincare, wellness' },
    { code: 'FOOD_BEVERAGE', name: 'Food & Beverage', icon: 'Utensils', desc: 'Restaurants, processing, food delivery' },
  ];

  for (const ind of initialIndustries) {
    await prisma.businessCategory.upsert({
      where: { code: ind.code },
      update: { name: ind.name, description: ind.desc, icon: ind.icon },
      create: { code: ind.code, name: ind.name, description: ind.desc, icon: ind.icon },
    });
  }
  console.log(`✅ Seeded all 20 Master Business Industries.`);
  console.log('🎉 FlowReach AI Phase 2 database seed complete!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

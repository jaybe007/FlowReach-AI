export enum RoleCode {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ORG_OWNER = 'ORG_OWNER',
  ORG_ADMIN = 'ORG_ADMIN',
  MANAGER = 'MANAGER',
  SALES_REP = 'SALES_REP',
  STAFF = 'STAFF',
}

export enum PermissionCode {
  // Super Admin Platform Controls
  PLATFORM_MANAGE = 'platform:manage',
  PLATFORM_METRICS = 'platform:metrics',
  TENANTS_MANAGE = 'tenants:manage',

  // Organisation Management
  ORG_READ = 'org:read',
  ORG_UPDATE = 'org:update',
  ORG_DELETE = 'org:delete',
  ORG_SETTINGS = 'org:settings',

  // User & Member Management
  MEMBERS_READ = 'members:read',
  MEMBERS_INVITE = 'members:invite',
  MEMBERS_UPDATE = 'members:update',
  MEMBERS_DELETE = 'members:delete',

  // Roles & Permissions Management
  ROLES_READ = 'roles:read',
  ROLES_MANAGE = 'roles:manage',

  // Audit Logs
  AUDIT_READ = 'audit:read',

  // Phase 2 Discovery Permissions
  DISCOVERY_SEARCH = 'discovery:search',
  DISCOVERY_READ = 'discovery:read',

  // Phase 3 CRM Permissions
  LEADS_READ = 'leads:read',
  LEADS_WRITE = 'leads:write',
  LEADS_DELETE = 'leads:delete',
  LEADS_EXPORT = 'leads:export',
  LEADS_ASSIGN = 'leads:assign',
  PIPELINES_MANAGE = 'pipelines:manage',
  TASKS_MANAGE = 'tasks:manage',
  ICP_MANAGE = 'icp:manage',
  BOTS_READ = 'bots:read',
  BOTS_MANAGE = 'bots:manage',
  WORKFLOWS_READ = 'workflows:read',
  WORKFLOWS_MANAGE = 'workflows:manage',
  BILLING_READ = 'billing:read',
  BILLING_MANAGE = 'billing:manage',
}

export interface ISystemRoleDefinition {
  name: string;
  code: RoleCode;
  description: string;
  permissions: PermissionCode[];
}

export const SYSTEM_ROLE_DEFINITIONS: Record<RoleCode, ISystemRoleDefinition> = {
  [RoleCode.SUPER_ADMIN]: {
    name: 'Super Administrator',
    code: RoleCode.SUPER_ADMIN,
    description: 'Cloud Current executive control with global cross-tenant privileges',
    permissions: Object.values(PermissionCode),
  },
  [RoleCode.ORG_OWNER]: {
    name: 'Organisation Owner',
    code: RoleCode.ORG_OWNER,
    description: 'Complete administrative and commercial ownership of the organisation',
    permissions: [
      PermissionCode.ORG_READ,
      PermissionCode.ORG_UPDATE,
      PermissionCode.ORG_DELETE,
      PermissionCode.ORG_SETTINGS,
      PermissionCode.MEMBERS_READ,
      PermissionCode.MEMBERS_INVITE,
      PermissionCode.MEMBERS_UPDATE,
      PermissionCode.MEMBERS_DELETE,
      PermissionCode.ROLES_READ,
      PermissionCode.ROLES_MANAGE,
      PermissionCode.AUDIT_READ,
      PermissionCode.DISCOVERY_SEARCH,
      PermissionCode.DISCOVERY_READ,
      PermissionCode.LEADS_READ,
      PermissionCode.LEADS_WRITE,
      PermissionCode.LEADS_DELETE,
      PermissionCode.LEADS_EXPORT,
      PermissionCode.LEADS_ASSIGN,
      PermissionCode.PIPELINES_MANAGE,
      PermissionCode.TASKS_MANAGE,
      PermissionCode.ICP_MANAGE,
      PermissionCode.PIPELINES_MANAGE,
      PermissionCode.TASKS_MANAGE,
      PermissionCode.ICP_MANAGE,
      PermissionCode.BOTS_READ,
      PermissionCode.BOTS_MANAGE,
      PermissionCode.WORKFLOWS_READ,
      PermissionCode.WORKFLOWS_MANAGE,
      PermissionCode.BILLING_READ,
      PermissionCode.BILLING_MANAGE,
    ],
  },
  [RoleCode.ORG_ADMIN]: {
    name: 'Organisation Administrator',
    code: RoleCode.ORG_ADMIN,
    description: 'Operational manager with user invitation and configuration rights',
    permissions: [
      PermissionCode.ORG_READ,
      PermissionCode.ORG_UPDATE,
      PermissionCode.ORG_SETTINGS,
      PermissionCode.MEMBERS_READ,
      PermissionCode.MEMBERS_INVITE,
      PermissionCode.MEMBERS_UPDATE,
      PermissionCode.ROLES_READ,
      PermissionCode.AUDIT_READ,
      PermissionCode.DISCOVERY_SEARCH,
      PermissionCode.DISCOVERY_READ,
      PermissionCode.LEADS_READ,
      PermissionCode.LEADS_WRITE,
      PermissionCode.LEADS_EXPORT,
      PermissionCode.LEADS_ASSIGN,
      PermissionCode.PIPELINES_MANAGE,
      PermissionCode.TASKS_MANAGE,
      PermissionCode.ICP_MANAGE,
      PermissionCode.BOTS_READ,
      PermissionCode.BOTS_MANAGE,
      PermissionCode.WORKFLOWS_READ,
      PermissionCode.WORKFLOWS_MANAGE,
      PermissionCode.BILLING_READ,
    ],
  },
  [RoleCode.MANAGER]: {
    name: 'Manager',
    code: RoleCode.MANAGER,
    description: 'Team lead overseeing sales operations and members',
    permissions: [
      PermissionCode.ORG_READ,
      PermissionCode.MEMBERS_READ,
      PermissionCode.ROLES_READ,
      PermissionCode.AUDIT_READ,
      PermissionCode.DISCOVERY_SEARCH,
      PermissionCode.DISCOVERY_READ,
      PermissionCode.LEADS_READ,
      PermissionCode.LEADS_WRITE,
      PermissionCode.LEADS_EXPORT,
      PermissionCode.LEADS_ASSIGN,
      PermissionCode.PIPELINES_MANAGE,
      PermissionCode.TASKS_MANAGE,
      PermissionCode.ICP_MANAGE,
      PermissionCode.BOTS_READ,
      PermissionCode.WORKFLOWS_READ,
    ],
  },
  [RoleCode.SALES_REP]: {
    name: 'Sales Representative',
    code: RoleCode.SALES_REP,
    description: 'Sales professional handling leads, inquiries, and customer interactions',
    permissions: [
      PermissionCode.ORG_READ,
      PermissionCode.MEMBERS_READ,
      PermissionCode.DISCOVERY_SEARCH,
      PermissionCode.DISCOVERY_READ,
      PermissionCode.LEADS_READ,
      PermissionCode.LEADS_WRITE,
      PermissionCode.TASKS_MANAGE,
      PermissionCode.BOTS_READ,
    ],
  },
  [RoleCode.STAFF]: {
    name: 'Staff Member',
    code: RoleCode.STAFF,
    description: 'Basic workspace member with read-only visibility into assigned resources',
    permissions: [
      PermissionCode.ORG_READ,
      PermissionCode.MEMBERS_READ,
      PermissionCode.DISCOVERY_READ,
      PermissionCode.LEADS_READ,
    ],
  },
};

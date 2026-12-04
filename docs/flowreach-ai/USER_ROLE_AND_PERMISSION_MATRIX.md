# FlowReach AI — User Role and Permission Matrix

> **Document Reference:** `FR-DOC-S1-006` | **Version:** `1.0.0-stage1` | **Status:** `Draft — Stage 1 Foundation Baseline`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Source Authority:** `packages/shared/src/constants/rbac.constants.ts`, `apps/api/src/common/guards/`, `apps/api/src/modules/{auth,roles,security,saas-admin-console}/`  
> **Last Updated:** 2026-12-03

---

## Table of Contents

1. [Overview of Implemented RBAC Architecture](#1-overview-of-implemented-rbac-architecture)
2. [Reconciliation Against Investigated Enterprise Role Categories](#2-reconciliation-against-investigated-enterprise-role-categories)
3. [Implemented System Roles (`RoleCode` — 7 Roles)](#3-implemented-system-roles-rolecode--7-roles)
4. [Complete Permission Matrix (All `94` `PermissionCode` Values)](#4-complete-permission-matrix-all-94-permissioncode-values)
5. [Custom Organisation Roles & Security Guards](#5-custom-organisation-roles--security-guards)
6. [Known RBAC & UI Access-Control Gaps](#6-known-rbac--ui-access-control-gaps)

---

## 1. Overview of Implemented RBAC Architecture

FlowReach AI implements database-backed Role-Based Access Control (`Role`, `Permission`, `RolePermission`, `UserRole`) seeded by `apps/api/prisma/seed.ts` and defined in `packages/shared/src/constants/rbac.constants.ts`:
- **Total System Roles:** **`7`** values in `RoleCode`.
- **Total Canonical Permissions:** **`94`** values in `PermissionCode`.
- **Platform vs. Tenant Separation:** `User.isSuperAdmin` (boolean) + `RoleCode.SUPER_ADMIN` govern Cloud Current platform operations; `PLATFORM_ONLY_PERMISSION_PREFIXES` (`packages/shared/src/constants/compliance-audit.constants.ts`) enforces that non-`SUPER_ADMIN` roles never receive platform-only permissions.
- **Guard Behavior Note:** `JwtStrategy` (`jwt.strategy.ts`) loads the user's active organisation memberships and `UserRole -> RolePermission -> Permission` mappings on every authenticated request; `TenantGuard`, `PermissionsGuard`, and `EntitlementGuard` all allow `user.isSuperAdmin` bypass for platform administration.

---

## 2. Reconciliation Against Investigated Enterprise Role Categories

To ensure manuals never invent non-existent roles, all 18 investigated role categories were verified against `RoleCode`, `PermissionCode`, guards, and UI code:

| Investigated Category | Exists in Code? | Actual RBAC Mapping / Finding |
| :--- | :---: | :--- |
| **Platform Super Administrator** | **Yes (Explicit)** | `RoleCode.SUPER_ADMIN` (`94/94` perms) + `User.isSuperAdmin === true` (`SuperAdminGuard`, `assertSuperAdmin()`) |
| **Platform Administrator** | **No** | Neither `PlatformRole` enum nor `PlatformRoleGuard` exists; all platform admin routes require `isSuperAdmin` |
| **Organisation Owner** | **Yes (Explicit)** | `RoleCode.ORG_OWNER` (`66` perms); auto-assigned on organisation creation & seeded for demo org |
| **Organisation Administrator** | **Yes (Explicit)** | `RoleCode.ORG_ADMIN` (`46` perms) |
| **Department Manager** | **No** | `OrganisationUnit` / `SupportDepartment` exist as data models, not RBAC roles |
| **Sales Manager** | **Via `MANAGER`** | Represented by `RoleCode.MANAGER` (*"Team lead overseeing sales operations and members"*, `17` perms) |
| **Sales Representative** | **Yes (Explicit)** | `RoleCode.SALES_REP` (`8` perms) |
| **Marketing Manager** | **No** | No marketing-specific `RoleCode` or dedicated `PermissionCode` values exist |
| **Marketing Staff** | **No** | Not defined |
| **Finance Manager** | **Via `FINANCE_ADMIN`** | `RoleCode.FINANCE_ADMIN` (`39` perms covering billing, payments, refund approval, reconciliation, tax, portal, tenant contracts) |
| **Finance Staff** | **No** | Only a single `FINANCE_ADMIN` system role exists (custom roles can be created per tenant via `RolesController`) |
| **HR Manager** | **No** | `HrDomainAdapter` exists only as a simulated workflow action adapter, not an RBAC role |
| **HR Staff** | **No** | Not defined |
| **Customer Support Manager** | **No (Partial Bundle)** | `SupportDepartmentMember` governs helpdesk team assignment; `portal:support:manage` is bundled inside `ORG_OWNER`, `ORG_ADMIN`, `FINANCE_ADMIN`, `MANAGER` |
| **Customer Support Staff** | **No** | Not defined |
| **Workflow Designer** | **Permission Bundle Only** | `workflows:manage` + `workflows:read` are assigned to `ORG_OWNER` & `ORG_ADMIN` (`workflows:read` in `MANAGER`); no separate `WORKFLOW_DESIGNER` system role |
| **Workflow Approver** | **Resource Assignment Only** | Handled dynamically via `EnterpriseWorkflowApprovalAssignment` (`user`, `role`, `team`, `department`, `manager`) and Super Admin `MakerCheckerApproval` |
| **Ordinary Employee** | **Yes as `STAFF`** | `RoleCode.STAFF` (*"Basic workspace member with read-only visibility into assigned resources"*, `4` perms) |

---

## 3. Implemented System Roles (`RoleCode` — 7 Roles)

| System Role | Scope | Permission Count | Summary of Authority |
| :--- | :--- | ---: | :--- |
| `SUPER_ADMIN` | Cloud Current Platform (`isSuperAdmin`) | **94 / 94** | Full platform governance, catalogue/price books, impersonation, maker-checker, ledger, dunning, contracts, compliance audit, plus tenant bypass. |
| `ORG_OWNER` | Tenant Organisation | **66** | Full workspace ownership: org/member/role management, billing, payments, refunds, tax, licensing, portal, tenant contracts, CRM, workflows, audit logs. *(Excludes all `PLATFORM_ONLY_PERMISSION_PREFIXES` and `PLATFORM_ADMIN`.)* |
| `ORG_ADMIN` | Tenant Organisation | **46** | Operational admin: members, roles, bots, workflows, CRM/discovery, billing read/manage, licensing deploy/read, portal support. *(No `org:manage`, `org:delete`, `payments:*`, or `tax:*`.)* |
| `FINANCE_ADMIN` | Tenant Organisation | **39** | Commercial finance officer: billing, subscriptions, payments, refunds (request & approve), reconciliation, tax compliance, commercial portal, tenant contracts. *(No CRM/workflow/member write access.)* |
| `MANAGER` | Tenant Organisation | **17** | Sales/team lead: org/members/roles/audit read, full discovery & leads/pipelines/tasks/ICP management, bots/workflows read, commercial portal read & support tickets. |
| `SALES_REP` | Tenant Organisation | **8** | Frontline sales: `org:read`, `members:read`, `discovery:read/search`, `leads:read/write`, `tasks:manage`, `bots:read`. |
| `STAFF` | Tenant Organisation | **4** | Read-only baseline member: `org:read`, `members:read`, `discovery:read`, `leads:read`. |

---

## 4. Complete Permission Matrix (All `94` `PermissionCode` Values)

Legend: `✓` = Granted in `SYSTEM_ROLE_DEFINITIONS` (`rbac.constants.ts`), `—` = Not granted.

| Domain | Permission Codes (`PermissionCode`) | `SUPER_ADMIN` | `ORG_OWNER` | `ORG_ADMIN` | `FINANCE_ADMIN` | `MANAGER` | `SALES_REP` | `STAFF` |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Platform** (1) | `platform:admin` | ✓ | — | — | — | — | — | — |
| **Organisation** (3) | `org:read` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| | `org:manage` | ✓ | ✓ | — | — | — | — | — |
| | `org:delete` | ✓ | ✓ | — | — | — | — | — |
| **Members & Roles & Audit** (5) | `members:read` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| | `members:manage`, `roles:manage` | ✓ | ✓ | ✓ | — | — | — | — |
| | `roles:read` | ✓ | ✓ | ✓ | — | ✓ | — | — |
| | `audit:read` | ✓ | ✓ | ✓ | ✓ | ✓ | — | — |
| **Discovery & CRM** (9) | `discovery:read`, `leads:read` | ✓ | ✓ | ✓ | — | ✓ | ✓ | ✓ |
| | `discovery:search`, `leads:write`, `tasks:manage` | ✓ | ✓ | ✓ | — | ✓ | ✓ | — |
| | `discovery:manage`, `pipelines:manage`, `icp:manage` | ✓ | ✓ | ✓ | — | ✓ | — | — |
| | `leads:delete` | ✓ | ✓ | ✓ | — | — | — | — |
| **Bots & Workflows** (4) | `bots:read` | ✓ | ✓ | ✓ | — | ✓ | ✓ | — |
| | `workflows:read` | ✓ | ✓ | ✓ | — | ✓ | — | — |
| | `bots:manage`, `workflows:manage` | ✓ | ✓ | ✓ | — | — | — | — |
| **Legacy Billing & Subscriptions** (6) | `billing:read` | ✓ | ✓ | ✓ | ✓ | — | — | — |
| | `billing:manage`, `subscriptions:read`, `subscriptions:cancel`, `usage:read` | ✓ | ✓ | — | ✓ | — | — | — |
| | `subscriptions:manage` | ✓ | ✓ | ✓ | ✓ | — | — | — |
| **Commercial Customers & Catalogue** (8) | `commercial:catalogue:manage`, `subscriptions:admin` | ✓ | — | — | — | — | — | — |
| | `commercial:customers:read`, `commercial:customers:manage`, `commercial:privacy:manage` | ✓ | ✓ | ✓ | ✓ *(read only)* | — | — | — |
| *(Note: `ORG_ADMIN` & `ORG_OWNER` hold all 3 `commercial:customers/privacy`; `FINANCE_ADMIN` holds `commercial:customers:read`)* | | | | | | | | |
| **Payment Engine** (11) | `payments:read`, `payments:initiate`, `payments:refund:request`, `payments:refund:approve`, `payments:reconciliation:read`, `payments:reconciliation:manage`, `payments:reports:read`, `payments:admin` | ✓ *(all 11)* | ✓ *(7 tenant/report perms; check `payments:admin` / `gateways` / `admin:read` below)* | — | ✓ *(same 7 finance perms)* | — | — | — |
| | `payments:gateways:manage`, `payments:reconciliation:resolve`, `payments:admin:read` | ✓ | — | — | — | — | — | — |
| **Customer Billing & Invoices** (7) | `billing:invoices:read`, `billing:payments:read`, `billing:profile:manage`, `billing:contacts:manage` | ✓ | ✓ | ✓ *(`invoices:read` only)* | ✓ | — | — | — |
| | `billing:invoices:manage`, `billing:credit_notes:manage`, `billing:admin` | ✓ | — | — | — | — | — | — |
| **Global Tax Engine** (7) | `tax:read`, `tax:calculate`, `tax:registrations:manage`, `tax:exemptions:manage` | ✓ | ✓ | — | ✓ | — | — | — |
| | `tax:admin`, `tax:rates:manage`, `tax:reports:manage` | ✓ | — | — | — | — | — | — |
| **Enterprise Licensing** (6) | `licensing:read`, `licensing:deployments:manage` | ✓ | ✓ | ✓ | — | — | — | — |
| | `licensing:admin`, `licensing:keys:manage`, `licensing:issue`, `licensing:revoke` | ✓ | — | — | — | — | — | — |
| **Commercial Portal** (5) | `portal:overview:read`, `portal:billing:read`, `portal:support:manage` | ✓ | ✓ | ✓ | ✓ | ✓ *(`overview:read`, `support:manage`)* | — | — |
| | `portal:subscriptions:manage`, `portal:payment_methods:manage` | ✓ | ✓ | — | ✓ | — | — | — |
| **SaaS Admin Console** (6) | `saas_admin:overview:read`, `saas_admin:customers:manage`, `saas_admin:approvals:request`, `saas_admin:approvals:decide`, `saas_admin:impersonation:manage`, `saas_admin:audit:read` | ✓ | — | — | — | — | — | — |
| **Revenue Intelligence** (4) | `revenue_intel:overview:read`, `revenue_intel:snapshots:manage`, `revenue_intel:ledger:read`, `revenue_intel:exports:manage` | ✓ | — | — | — | — | — | — |
| **Collections & Dunning** (4) | `collections:overview:read`, `collections:renewals:manage`, `dunning:policies:manage`, `dunning:executions:manage` | ✓ | — | — | — | — | — | — |
| **Enterprise Contracts & Provisioning** (5) | `contracts:tenant:read` | ✓ | ✓ | — | ✓ | — | — | — |
| | `contracts:read`, `contracts:manage`, `contracts:countersign`, `provisioning:manage` | ✓ | — | — | — | — | — | — |
| **Compliance Audit** (3) | `compliance_audit:read`, `compliance_audit:run`, `compliance_audit:findings:manage` | ✓ | — | — | — | — | — | — |

*(Note: Consult `packages/shared/src/constants/rbac.constants.ts` lines 139–266 for exact per-permission array assignments during Stage 3 Admin Manual authoring.)*

---

## 5. Custom Organisation Roles & Security Guards

- **Custom Tenant Roles (`RolesService`):** Any user holding `roles:manage` (`ORG_OWNER`, `ORG_ADMIN`) can create custom `Role` records scoped to their `organisationId` and map any existing `Permission` entries via `POST /api/v1/roles`. This is the supported mechanism when a tenant needs specialised roles such as *"Workflow Designer"* or *"Marketing Coordinator"*.
- **Implemented API Guards (`8` total):**
  1. `JwtAuthGuard` — enforces JWT auth unless `@Public()`.
  2. `TenantGuard` — resolves `organisationId` (`params`, `x-tenant-id`, `body`, `query`, `user.activeOrganisationId`) and verifies active `OrganisationMember`.
  3. `PermissionsGuard` — validates `@Permissions(...)` against tenant-scoped `UserRole -> RolePermission -> Permission`.
  4. `EntitlementGuard` — enforces `@RequireFeature(...)` plan entitlements.
  5. `SuperAdminGuard` — verifies `user.isSuperAdmin === true`.
  6. `OpenApiAuthGuard` + `RequireScopesGuard` — validates `fr_live_*` API keys and `fr_tok_*` OAuth tokens with `@RequireScopes(...)`.
  7. `MfaRequiredGuard` — checks `mfaSecret` & `isMfaVerified`.

---

## 6. Known RBAC & UI Access-Control Gaps

1. **Zero Client-Side Sidebar / Route Role Filtering:** `apps/web/src/components/layout/Sidebar.tsx` and `apps/web/src/App.tsx` display all 15 sections (69 links, including Cloud Current `SUPER_ADMIN` consoles) to every logged-in user regardless of `RoleCode`. Server-side API guards still return HTTP `403 Forbidden` on unauthorized calls.
2. **Legacy Controllers Missing Fine-Grained `@Permissions()`:** Several Phases 2–9 and 15–21 controllers enforce `JwtAuthGuard` + `TenantGuard` without per-route `@Permissions(...)` decorators (relying on tenant membership isolation rather than action-level RBAC).
3. **`MfaRequiredGuard` Runtime Gap:** `JwtStrategy.validate()` does not populate `user.isMfaVerified`, limiting standalone enforcement of `MfaRequiredGuard` compared to login-time `AuthService` TOTP checks.
4. **`RoleCode` Breadth Gap vs. Enterprise Personas:** Dedicated roles for Marketing, HR, Customer Support, and Finance Staff do not exist as default system roles (`seed.ts`).

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*

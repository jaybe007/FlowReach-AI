# FlowReachAI - Phase 1 Implementation Plan: Enterprise Application Foundation

**Document Reference:** CC-PLAN-P1-001  
**Project Owner:** Cloud Current International Limited  
**Product:** FlowReach AI  
**Tagline:** Discover. Connect. Automate. Grow.  
**Author:** Senior Enterprise Software Engineering Team  
**Date:** November 21, 2026  
**Status:** Approved for Implementation  

---

## 1. Objectives & Scope of Phase 1

Phase 1 establishes the rock-solid, production-ready enterprise foundation for FlowReach AI. As specified in **Master Prompt 002**, Phase 1 strictly implements the core platform foundation:
- Monorepo structure (`apps/web`, `apps/api`, `apps/worker`, `packages/shared`, `packages/config`, `infrastructure`, `tests`).
- PostgreSQL relational schema and Prisma ORM migrations, seeds, and models.
- Multi-tenant organisation management with strict backend tenant isolation.
- Complete authentication engine (registration, email verification, login, logout, password reset, refresh token rotation, session management, brute-force protection).
- Hierarchical Role-Based Access Control (RBAC) with backend-enforced guards.
- Enterprise React frontend with Vite, Tailwind CSS, dark/obsidian theme, and the 11 required initial pages.
- Modular NestJS backend API with OpenAPI/Swagger documentation, global validation, exception filters, and rate limiting.
- Redis and BullMQ background worker infrastructure for asynchronous processing (email queue, audit queue).
- Email service abstraction with transactional templates and development testing mode.
- Comprehensive automated test suite (unit, integration, and E2E tests).

*Strict Boundary:* The business discovery engine, lead generation, CRM pipelines, Telegram bot integrations, and AI workflow modules remain out-of-scope for Phase 1 and will be introduced in subsequent phases.

---

## 2. Monorepo Architecture

We use **npm workspaces** to manage the monorepo cleanly and reliably:

```
FlowReachAI/
├── apps/
│   ├── web/                    # React 18/19 + TypeScript + Vite + Tailwind CSS
│   ├── api/                    # NestJS 10+ REST API Application
│   └── worker/                 # BullMQ Background Job Worker Application
├── packages/
│   ├── shared/                 # Shared TypeScript DTOs, interfaces, constants, validation
│   └── config/                 # Shared ESLint, Prettier, and TypeScript configurations
├── infrastructure/
│   ├── docker/                 # Docker Compose, init scripts, and Dockerfiles
│   │   ├── docker-compose.yml  # Local PostgreSQL 16, Redis 7.2, MailHog stack
│   │   └── postgres/init.sql   # Postgres init script & extensions
├── docs/                       # Enterprise Architecture & PRD documentation suite
├── tests/                      # Monorepo Integration & E2E test suites
├── package.json                # Monorepo root workspace orchestrator
├── tsconfig.base.json          # Root TypeScript configuration
└── .env.example                # Unified environment variable template
```

---

## 3. Database & Multi-Tenancy Architecture (Prisma ORM)

### 3.1 Relational Schema (Phase 1 Baseline)
- **`Organisation`**: Core tenant entity (`id`, `name`, `slug`, `countryCode`, `currency`, `status`, `settings`, `createdAt`, `updatedAt`).
- **`User`**: User identity (`id`, `email`, `passwordHash`, `firstName`, `lastName`, `phone`, `isActive`, `isSuperAdmin`, `isEmailVerified`, `mfaEnabled`, `lastLoginAt`, `lastLoginIp`).
- **`OrganisationMember`**: Tenant membership mapping (`id`, `organisationId`, `userId`, `status`, `joinedAt`).
- **`Role`**: RBAC role definitions (`id`, `organisationId` [nullable for system roles], `name`, `code`, `description`, `isSystemRole`).
- **`Permission`**: Platform permission codes (`id`, `code`, `category`, `description`).
- **`RolePermission`**: Role-to-permission mapping (`roleId`, `permissionId`).
- **`UserRole`**: User-to-role assignment scoped to tenant (`id`, `organisationId`, `userId`, `roleId`, `assignedBy`, `assignedAt`).
- **`UserSession`**: Active user sessions (`id`, `userId`, `refreshTokenHash`, `ipAddress`, `userAgent`, `expiresAt`, `isRevoked`, `createdAt`).
- **`EmailVerificationToken`**: Tokenized email confirmation (`id`, `userId`, `token`, `expiresAt`, `createdAt`).
- **`PasswordResetToken`**: Password recovery token (`id`, `userId`, `token`, `expiresAt`, `isUsed`, `createdAt`).
- **`OrganisationInvitation`**: Team invitation workflow (`id`, `organisationId`, `email`, `roleId`, `token`, `invitedById`, `status`, `expiresAt`, `createdAt`).
- **`AuditLog`**: Immutable security log (`id`, `organisationId`, `userId`, `action`, `resource`, `resourceId`, `details`, `ipAddress`, `userAgent`, `createdAt`).

### 3.2 Tenant Isolation Guarantee
- **Prisma Tenant Middleware & NestJS Interceptors**: Every data operation requiring tenant scope automatically attaches the resolved `organisationId`.
- **Tenant Guard**: Validates that the active authenticated user belongs to the requested organization before allowing handler execution.
- **Cross-Tenant Attack Prevention**: Accessing another organization's ID in any route yields an immediate `403 Forbidden` response.

---

## 4. Authentication & Security Architecture

1. **Password Security**: Passwords hashed using industry-standard **Argon2id** (or bcrypt with 12 salt rounds). Plaintext passwords are never stored or logged.
2. **Stateless JWT + Refresh Token Rotation**:
   - Access Token: Short-lived (15 minutes), signed with RS256/HS256.
   - Refresh Token: Long-lived (7 days), stored securely, rotated upon use. Reuse detection instantly invalidates all active sessions for the user.
3. **Email Verification**: User registration triggers a tokenized verification email. Unverified accounts have restricted access until verified.
4. **Brute Force Protection**: NestJS Throttler guards endpoints; failed login attempts trigger progressive delays and account lockout after 5 consecutive failures within a 15-minute window.
5. **Audit Logging**: Every authentication event (`auth.register`, `auth.login`, `auth.logout`, `auth.password_reset`, `auth.failed_attempt`) is logged to the `AuditLog` table.

---

## 5. Background Jobs & Worker Architecture (BullMQ + Redis)

1. **Queues**:
   - `email.queue`: Handles asynchronous dispatch of verification emails, password resets, and team invitations.
   - `audit.queue`: Asynchronous logging of high-volume non-blocking audit events.
2. **Worker Process (`apps/worker`)**:
   - Independent Node.js / NestJS worker application consuming BullMQ queues.
   - Automatic exponential backoff (2s, 8s, 32s) for transient external failures.
   - Dead letter tracking for permanently failing jobs.
   - Development fallback: If external SMTP is not configured, emails are cleanly formatted and logged to local storage or console without pretending delivery succeeded.

---

## 6. Frontend Enterprise Application (React + Tailwind)

### 6.1 Theme & Layout
- **Brand Identity**: FlowReach AI — *A Cloud Current Product* ("Discover. Connect. Automate. Grow.").
- **Design Tokens**: Obsidian/Dark enterprise theme (`#020617` base, `#0f172a` surface, `#6366f1` Indigo brand primary).
- **Core Layout**: Collapsible enterprise sidebar, top navigation bar with organization selector, notifications menu, and user profile dropdown.

### 6.2 The 11 Required Initial Pages
1. `/login`: Secure login with email, password, and "Remember me".
2. `/register`: New user registration with validation and terms acceptance.
3. `/forgot-password`: Password reset request form.
4. `/reset-password`: Token-validated new password submission.
5. `/verify-email`: Email verification confirmation screen.
6. `/onboarding`: First-time organization setup wizard.
7. `/dashboard`: Main executive workspace with real metric placeholders and clear empty states.
8. `/settings/organisation`: Organization name, slug, country, currency, and business profile.
9. `/settings/users`: Team member roster, invitation modal, role assignments, and member removal.
10. `/settings/roles`: Roles and permissions matrix viewer.
11. `/settings/profile`: Personal profile, name, phone, password change, and active session manager.

---

## 7. Implementation Steps Execution Sequence

1. **Phase 1.1**: Initialize monorepo root (`package.json`, workspaces, `tsconfig.base.json`, shared packages).
2. **Phase 1.2**: Build `@flowreach/shared` package (DTOs, TypeScript types, constants, permissions).
3. **Phase 1.3**: Build `@flowreach/config` package (TypeScript and linting presets).
4. **Phase 1.4**: Implement Database Foundation with Prisma ORM in `apps/api/prisma` (schema, migrations, seed script).
5. **Phase 1.5**: Implement NestJS Backend API (`apps/api`) with all required modules (Auth, Users, Orgs, Members, Roles, Sessions, Audit, Health, Swagger).
6. **Phase 1.6**: Implement Email Infrastructure & Service abstraction (Templates, development logger, SMTP).
7. **Phase 1.7**: Implement BullMQ background job queues and worker application (`apps/worker`).
8. **Phase 1.8**: Implement React Frontend (`apps/web`) with Tailwind CSS and all 11 pages.
9. **Phase 1.9**: Implement comprehensive automated test suites (unit, integration, e2e).
10. **Phase 1.10**: Build, verify, test tenant isolation end-to-end, and prepare final Phase 1 delivery report.

# FlowReach AI — Organisation Administrator Manual

> **Document Reference:** `FR-DOC-ADM-001` | **Version:** `1.0.0-stage4` | **Status:** `Draft — Stage 4 Review Edition`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Classification:** Restricted — Organisation Administrators (`ORG_OWNER`, `ORG_ADMIN`, `FINANCE_ADMIN`)  
> **Canonical Source:** `docs/flowreach-ai/03-administrator-guides/ORGANISATION_ADMINISTRATOR_MANUAL.md`  
> **Last Updated:** 2026-12-04

---

## Table of Contents

1. [Document Metadata, Scope & Security Boundary](#1-document-metadata-scope--security-boundary)
2. [Organisation Governance & Multi-Entity Settings](#2-organisation-governance--multi-entity-settings)
3. [User Lifecycle, Invitations & Membership Control](#3-user-lifecycle-invitations--membership-control)
4. [RBAC Roles & Custom Role Administration](#4-rbac-roles--custom-role-administration)
5. [Security Center, TOTP MFA, Incidents & NDPA/GDPR Privacy (DSR)](#5-security-center-totp-mfa-incidents--ndpagdpr-privacy-dsr)
6. [Telegram Bot & Multichannel Communication Administration](#6-telegram-bot--multichannel-communication-administration)
7. [Commercial Finance, Billing, Tax & Enterprise Licensing Administration](#7-commercial-finance-billing-tax--enterprise-licensing-administration)
8. [Integration Hub, Developer API Keys, OAuth 2.0 & Webhooks](#8-integration-hub-developer-api-keys-oauth-20--webhooks)
9. [Organisation Audit Logs & Operational Troubleshooting](#9-organisation-audit-logs--operational-troubleshooting)

---

## 1. Document Metadata, Scope & Security Boundary

| Field | Value |
| :--- | :--- |
| Document ID | `FR-DOC-ADM-001` |
| Publication Track | `03-administrator-guides/` (Stage 4 Deliverable 1 of 2) |
| Target Roles | `ORG_OWNER` (`66` perms), `ORG_ADMIN` (`46` perms), `FINANCE_ADMIN` (`39` perms) |
| Strictly Excluded Scope | Cloud Current platform-level administration (`SUPER_ADMIN` / `PLATFORM_ONLY_PERMISSION_PREFIXES`) — covered exclusively in [`PLATFORM_ADMINISTRATOR_MANUAL.md`](./PLATFORM_ADMINISTRATOR_MANUAL.md) |
| Authoritative RBAC Reference | [`USER_ROLE_AND_PERMISSION_MATRIX.md`](../USER_ROLE_AND_PERMISSION_MATRIX.md) (`FR-DOC-S1-006`) |

| Version | Date | Author / Role | Summary of Changes |
| :--- | :--- | :--- | :--- |
| `1.0.0-stage4` | 2026-12-04 | Enterprise Admin & Security Audit | Initial Stage 4 Organisation Administrator Manual grounded in live PostgreSQL 16 verification and authentic screenshots. |

---

## 2. Organisation Governance & Multi-Entity Settings

### Procedure 2.1 — Configure Organisation Profile & Regional Defaults
1. **Who Can Perform:** `ORG_OWNER` (read-only visibility for `ORG_ADMIN`, `FINANCE_ADMIN`, `MANAGER`, `SALES_REP`, `STAFF`).
2. **Required Permissions:** `org:manage` (read: `org:read`; destructive workspace deletion: `org:delete` — `ORG_OWNER` only).
3. **Prerequisites:** Active organisation membership.
4. **Exact Navigation:** Sidebar -> **Administration** -> **Organisation Settings** (`/settings/organisation`).
5. **Step-by-Step Instructions:**
   1. Open **Organisation Settings** (`/settings/organisation`) to edit company name, country code, default currency, and workspace metadata.
   2. To create a secondary business entity under your account, click the Organisation Switcher dropdown in `TopNavbar` -> **Create New Organisation** (`/onboarding`).
   3. For enterprise multi-entity hierarchy (`EnterpriseGroup`, `OrganisationUnit`), white-label brand customisation, or custom domain DNS verification (`CNAME` / TXT challenge), navigate directly to `/global-saas` *(not currently listed in Sidebar)*.
6. **Expected Result:** Updated organisation settings persist immediately and apply across tenant-scoped modules.
7. **Possible Errors:** `403 Forbidden` if signed in as `ORG_ADMIN` (lacks `org:manage` and `org:delete`).
8. **Resolution Procedures:** Have an `ORG_OWNER` perform organisation-level profile updates or grant a custom role with `org:manage` if approved internally.

---

## 3. User Lifecycle, Invitations & Membership Control

### Procedure 3.1 — Invite, Update, or Suspend Organisation Members
1. **Who Can Perform:** `ORG_OWNER`, `ORG_ADMIN`.
2. **Required Permissions:** `members:read`, `members:manage`.
3. **Prerequisites:** Active seat capacity on your current subscription tier (1 to 100 seats across standard tiers).
4. **Exact Navigation:** Sidebar -> **Administration** -> **User Management** (`/settings/users`).
5. **Step-by-Step Instructions:**
   1. Open **User Management** (`/settings/users`) to view active members (`MemberStatus.active`), pending invitations (`InvitationStatus.pending`), and suspended users.
   2. Click **Invite Member**, enter the colleague's work email, assign an initial role (`ORG_ADMIN`, `FINANCE_ADMIN`, `MANAGER`, `SALES_REP`, `STAFF`, or a custom role), and submit (`POST /api/v1/organisations/:orgId/members/invite`).
   3. To revoke workspace access without deleting audit history, suspend the member (`MemberStatus.suspended`). `TenantGuard` immediately rejects subsequent requests for suspended memberships.
6. **Expected Result:** Invited users receive an onboarding link (via configured SMTP relay), and suspended users lose workspace access immediately.
7. **Possible Errors:**
   - **Seat quota exceeded** (`EntitlementGuard`).
   - **Invitation email not received** in self-hosted/local deployments where `EMAIL_PROVIDER=development` logs to console instead of SMTP.
8. **Resolution Procedures:** Upgrade plan seats via `/billing`, or confirm SMTP configuration with your platform operator.

---

## 4. RBAC Roles & Custom Role Administration

### Procedure 4.1 — Inspect System Roles & Create Custom Tenant Roles
1. **Who Can Perform:** `ORG_OWNER`, `ORG_ADMIN` (`MANAGER` has `roles:read` visibility only).
2. **Required Permissions:** `roles:read`, `roles:manage`.
3. **Prerequisites:** Clear least-privilege matrix for your internal teams.
4. **Exact Navigation:** Sidebar -> **Administration** -> **Roles & Permissions** (`/settings/roles`).
5. **Step-by-Step Instructions:**
   1. Review the **7 System Roles** displayed in the left column of **Roles & Permissions Matrix**:
      - Tenant-assignable roles: **Organisation Owner** (`ORG_OWNER`, `66` perms), **Organisation Administrator** (`ORG_ADMIN`, `46` perms), **Finance Administrator** (`FINANCE_ADMIN`, `39` perms), **Manager** (`MANAGER`, `17` perms), **Sales Representative** (`SALES_REP`, `8` perms), **Staff Member** (`STAFF`, `4` perms).
      - **Super Administrator** (`SUPER_ADMIN`, `94` perms) is reserved exclusively for Cloud Current platform operators and cannot be granted to tenant employees.
   2. Because dedicated Marketing, HR, Customer Support, and Workflow Designer system roles are not pre-seeded, click **Create Custom Role** (`POST /api/v1/roles`) to create tailored tenant roles mapped to exact `PermissionCode` entries (for example, granting `workflows:read` + `workflows:manage` to a *Workflow Designer*, or `portal:support:manage` to a *Support Lead*).
   3. Assign the custom role to users in **User Management** (`/settings/users`).
6. **Expected Result:** Custom role saves scoped strictly to your `organisationId` (`isSystemRole: false`) and is enforced immediately by `PermissionsGuard` on every API request.
7. **Possible Errors:**
   - Attempting to assign platform-only permissions (`saas_admin:*`, `revenue_intel:*`, `collections:*`, `dunning:*`, `contracts:*`, `provisioning:*`, `compliance_audit:*`) is blocked by platform governance.
   - Minor horizontal overflow on the permissions panel at 1440px viewport width (scroll horizontally inside the panel if the rightmost column clips).
8. **Resolution Procedures:** Assign only tenant-scoped permission codes and scroll the matrix container if needed on narrower desktop monitors.

![FlowReach AI Roles and Permissions Matrix](../08-screenshots-and-media/web-roles-permissions.png)
*Figure 1 — Authentic live capture of the Roles & Permissions Matrix (`/settings/roles`) showing all 7 system roles (`Finance Administrator` selected with `39` permissions granted) and the `Create Custom Role` workflow.*

---

## 5. Security Center, TOTP MFA, Incidents & NDPA/GDPR Privacy (DSR)

### Procedure 5.1 — Monitor Tenant Security Posture & Process Data Subject Requests (DSR)
1. **Who Can Perform:** `ORG_OWNER`, `ORG_ADMIN`.
2. **Required Permissions:** Authenticated admin membership (`SecurityController`).
3. **Prerequisites:** Active organisation workspace.
4. **Exact Navigation:** Sidebar -> **Security & Governance** -> **Enterprise Security Center** (`/security`).
5. **Step-by-Step Instructions:**
   1. On **Posture Overview**, monitor **MFA Adoption** (live percentage of enrolled active users), **Active Threat Alerts** (triggered by brute-force lockouts and prompt-injection detections), **Open Incidents**, and **Core Technical Controls Verification**.
   2. Switch to **MFA & Sessions** to enrol RFC 6238 TOTP MFA and monitor active sessions (`UserSession`).
   3. Switch to **Threat Alerts** and **Incident Console** to triage high-severity alerts (such as `AUTH_ACCOUNT_LOCKED` after 5 failed logins or `AI_PROMPT_INJECTION_DETECTED`).
   4. Switch to **Privacy & DSR** to log and execute statutory 30-day **NDPA / GDPR Data Subject Requests** (`DataPrivacyDsrService`):
      - **Data Export (`executeDataExport`):** Compiles structured JSON containing user and CRM lead records.
      - **Data Erasure (`executeDataErasure`):** Anonymises PII (`erased-<id>@deleted.flowreach.ai`), clears MFA secrets/recovery codes, and preserves relational foreign-key audit integrity.
   5. Review **AI Governance**, **Compliance Frameworks** *(internal control readiness matrices)*, **Vendor Risk** *(note: seeded vendor card references Resend as a sub-processor list item even though runtime email uses `nodemailer` SMTP)*, and **Policy Repository**.
6. **Expected Result:** MFA adoption increases cleanly, incidents are tracked with SLA records, and DSR requests complete within the 30-day statutory window.
7. **Possible Errors:** Standalone `MfaRequiredGuard` does not currently read an `isMfaVerified` JWT claim (`LIM-SEC-02`), though login-time TOTP MFA verification inside `AuthService` is enforced whenever `mfaSecret` is configured.
8. **Resolution Procedures:** Require all `ORG_OWNER`, `ORG_ADMIN`, and `FINANCE_ADMIN` users to enrol TOTP MFA on Day 1 and monitor adoption percentage on `/security`.

![FlowReach AI Enterprise Security Center](../08-screenshots-and-media/web-security-center.png)
*Figure 2 — Authentic live capture of Enterprise Security & Governance (`/security`) showing the 9 security tabs, live MFA adoption gauge, active alerts/incidents counters, and Core Technical Controls Verification.*

---

## 6. Telegram Bot & Multichannel Communication Administration

### Procedure 6.1 — Register Telegram Bots & Configure Email/WhatsApp Channels
1. **Who Can Perform:** `ORG_OWNER`, `ORG_ADMIN`.
2. **Required Permissions:** `bots:manage`, tenant admin access.
3. **Prerequisites:** Telegram bot token from `@BotFather`; SMTP host/credentials; Meta WhatsApp Cloud API Phone Number ID, Access Token, and App Secret; fail-closed `TELEGRAM_CRYPTO_KEY` configured on the backend server.
4. **Exact Navigation:**
   - Sidebar -> **Telegram Assistant** -> **Bot Administration** (`/admin/telegram`)
   - Sidebar -> **Multichannel Engagement** -> **Channel Integrations** (`/communication/channels`).
5. **Step-by-Step Instructions:**
   1. Open **Bot Administration** (`/admin/telegram`), add your BotFather token (encrypted at rest via `TelegramCryptoService` AES-256-GCM), and configure webhook routing.
   2. Open **Channel Integrations** (`/communication/channels`), configure your verified SMTP Email sender (with SPF, DKIM, and DMARC DNS records active) and Meta WhatsApp Cloud API (`v20.0`) account (enforcing HMAC-SHA256 `X-Hub-Signature-256` webhook validation and 24-hour session rules).
   3. Test message delivery and verify opt-out suppression handling (`List-Unsubscribe` headers).
6. **Expected Result:** Active bots and channels appear connected without falling back to simulated delivery tokens (`mock_` / `wamid.simulated.*`).
7. **Possible Errors:** Missing `TELEGRAM_CRYPTO_KEY` fails closed with HTTP `500` when saving bot tokens; Phase 20 `/marketing` bulk campaign dispatch currently simulates sends (`MultichannelDispatcherService`).
8. **Resolution Procedures:** Confirm `TELEGRAM_CRYPTO_KEY` posture with your platform operator and run live outbound email/WhatsApp campaigns via **Multichannel Engagement** (`/campaigns`).

---

## 7. Commercial Finance, Billing, Tax & Enterprise Licensing Administration

### Procedure 7.1 — Manage Billing Profile, Payments, Refunds, Tax & Licences
1. **Who Can Perform:** `ORG_OWNER` and `FINANCE_ADMIN` (for billing/payments/tax/contracts); `ORG_OWNER` and `ORG_ADMIN` (for licence seat deployments).
2. **Required Permissions:** `billing:manage`, `billing:invoices:read`, `billing:profile:manage`, `billing:contacts:manage`, `payments:initiate`, `payments:refund:request`, `payments:refund:approve`, `payments:reconciliation:manage`, `tax:calculate`, `tax:registrations:manage`, `tax:exemptions:manage`, `licensing:read`, `licensing:deployments:manage`, `contracts:tenant:read`.
3. **Prerequisites:** Active commercial plan and valid payment gateway setup (`Paystack`, `Stripe`, or `Flutterwave`).
4. **Exact Navigation:**
   - Sidebar -> **Billing & Monetisation** -> **Billing & Quotas** (`/billing`)
   - Sidebar -> **Billing & Monetisation** -> **Enterprise Licensing** (`/licensing`)
   - Direct URL -> `/self-service` *(Phase 22 Commercial Self-Service Portal)*.
5. **Step-by-Step Instructions:**
   1. Maintain legal billing entity details, VAT/GST registration numbers, exemption certificates, and invoice recipients inside `/billing`.
   2. Reconcile payments, approve customer-side refund requests where entitled, and download vector PDF invoices and credit notes.
   3. In **Enterprise Licensing** (`/licensing`), verify Ed25519-signed online/offline licence bundles and manage seat deployments.
6. **Expected Result:** Clean billing profiles, reconciled payments, verified tax calculations via `MANUAL_ENGINE`, and compliant seat licensing.
7. **Possible Errors (Known Build Limitations):**
   - Sidebar `Self-Service Portal` (`/portal`) currently opens the Phase 8 public portal (`LIM-WEB-02`).
   - Phase 22 tenant endpoints (`/api/v1/billing/overview`, `/api/v1/portal/*`, `/api/v1/licensing/*`, `/api/v1/tax/*`) currently suffer `LIM-API-01` (mounted on backend at `/api/v1/api/v1/...`), causing 404 responses on `/self-service` and sample fallback data on `/billing` until Engineering normalises controller prefixes.
8. **Resolution Procedures:** Use Phase 10 `/billing` subscription endpoints and Swagger (`/api/docs`) to confirm exact mounted paths during pilot testing, and coordinate with Cloud Current Support for enterprise contract adjustments.

---

## 8. Integration Hub, Developer API Keys, OAuth 2.0 & Webhooks

### Procedure 8.1 — Manage Connectors, Scoped API Keys & Outbound Webhooks
1. **Who Can Perform:** `ORG_OWNER`, `ORG_ADMIN`.
2. **Required Permissions:** Active tenant admin access (`IntegrationsModule`).
3. **Prerequisites:** OAuth client credentials or API keys from target external applications; `CONNECTOR_ENCRYPTION_KEY` configured on the server.
4. **Exact Navigation:** Sidebar -> **Ecosystem & Open API** -> **Integration Directory** (`/integrations`), **Developer Portal & API** (`/developers`), **Outbound Webhooks** (`/webhooks`).
5. **Step-by-Step Instructions:**
   1. In **Integration Directory** (`/integrations`), connect supported real-HTTP integrations (`HubSpot`, `Slack`, `Google Workspace`) and test connection health. *(Do not rely on `Jira`, `Mailchimp`, or `QuickBooks` for live production sync yet — those sync/action methods are simulated stubs; see [`INTEGRATION_INVENTORY.md`](../INTEGRATION_INVENTORY.md).)*
   2. In **Developer Portal & API** (`/developers`), generate scoped API keys (`fr_live_*`, stored as SHA-256 hashes — copy the plaintext key once upon creation) or register an OAuth 2.0 PKCE client (`/api/v1/oauth/*`).
   3. In **Outbound Webhooks** (`/webhooks`), register HTTPS destination endpoints (screened by DNS SSRF protection against private/loopback/metadata IPs) and verify incoming payloads on your receiver using the HMAC-SHA256 `X-FlowReach-Signature` header.
6. **Expected Result:** External tools authenticate cleanly with least-privilege scopes and receive cryptographically signed webhook events.
7. **Possible Errors:** `404 Not Found` calling Open API v1 at `/api/v1/leads` (`OpenApiV1Controller` is currently mounted at `/api/v1/api/v1/leads` due to `LIM-API-01`); SSRF rejection when pointing webhooks at `localhost` or RFC 1918 private IPs.
8. **Resolution Procedures:** Verify exact active Open API paths in Swagger (`/api/docs`) and always register public HTTPS webhook receivers.

---

## 9. Organisation Audit Logs & Operational Troubleshooting

- **Audit Trail Review:** Users with `audit:read` (`ORG_OWNER`, `ORG_ADMIN`, `FINANCE_ADMIN`, `MANAGER`) can monitor recent logins and mutations on `/dashboard` (`Security Audit Trail`) and query `/api/v1/audit-logs`.
- **Quick Admin Troubleshooting Matrix:**

| Issue | Root Cause | Action |
| :--- | :--- | :--- |
| Employees see Platform Admin menus in Sidebar | Web Sidebar lacks client-side role filtering (`LIM-SEC-01`) | Backend guards block unauthorized calls (`403`); train employees to use their department sections only. |
| Cannot locate Enterprise Support Helpdesk or Global SaaS settings | `/support` and `/global-saas` are routed in `App.tsx` but omitted from `Sidebar.tsx` (`LIM-WEB-03`) | Navigate directly to `/support` or `/global-saas` via browser URL. |
| AI Workflow Studio returns `401 Unauthorized` | `workflow-ai.api.ts` omits `Authorization` / `X-Tenant-Id` headers (`LIM-WEB-01`) | Author workflows directly in **Visual Designer** (`/workflows/designer`). |
| Scheduled workflows or renewals do not fire automatically | No active Redis/BullMQ worker or `@Cron` daemon running (`LIM-WRK-01`/`02`) | Trigger workflows/exports manually until worker bindings are deployed. |

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*

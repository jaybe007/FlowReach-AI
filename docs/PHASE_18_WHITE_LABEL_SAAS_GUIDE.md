# FlowReach AI — Phase 18: White-Label SaaS Platform Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 18 — Global Enterprise Multi-Tenant Management  
**Document Reference:** `docs/PHASE_18_WHITE_LABEL_SAAS_GUIDE.md`  

---

## 1. Executive Summary

The **White-Label SaaS Platform** enables accredited marketing agencies, technology resellers, and enterprise conglomerates to offer FlowReach AI under their own proprietary brand identity.

While the end-customer experiences a fully branded platform, **Cloud Current International Limited** maintains sole ownership, technical governance, and control over platform infrastructure, code, and global database operations.

---

## 2. White-Label Branding Engine

Visual and communication identity is managed via `WhiteLabelBranding` (Model 221):

```prisma
model WhiteLabelBranding {
  id                    String    @id @default(uuid())
  whiteLabelAccountId   String    @unique @map("white_label_account_id")
  brandName             String    @map("brand_name")
  tagline               String?
  logoUrl               String?   @map("logo_url")
  logoDarkUrl           String?   @map("logo_dark_url")
  faviconUrl            String?   @map("favicon_url")
  primaryColor          String    @default("#4F46E5") @map("primary_color")
  accentColor           String    @default("#06B6D4") @map("accent_color")
  emailSenderName       String?   @map("email_sender_name")
  emailSenderAddress    String?   @map("email_sender_address")
  supportEmail          String?   @map("support_email")
  helpCentreUrl         String?   @map("help_centre_url")
  customCss             String?   @db.Text @map("custom_css")
}
```

---

## 3. Brand Customisation Capabilities

| Feature Area | Customisation Supported | Security / Isolation Boundary |
| :--- | :--- | :--- |
| **Application Name** | Fully custom (e.g. "SalesPulse AI") | FlowReach AI branding completely removed |
| **Logos & Icons** | Light mode logo, Dark mode logo, Favicon | Hosted on CDN with tenant isolation |
| **Color Palettes** | Primary brand color, accent color, CSS tokens | Injected at runtime as CSS variables (`:root`) |
| **Login / Sign-up** | Custom hero messaging, custom background graphics | Standard secure JWT / OAuth authentication |
| **Email Communications** | Custom sender name, email address, HTML headers | Custom SMTP / Resend domain with SPF & DKIM |
| **Help Centre** | Dedicated documentation link / support desk | Embedded or redirected to agency help portal |
| **Custom CSS** | Sanity-checked CSS rules for header / footer tweaks | HTML/JS tags stripped to prevent XSS attacks |

---

## 4. Zero Platform Disclosure & Governance Safeguards

To protect Cloud Current International Limited's intellectual property and ensure tenant safety:
1. **Source Code Protection:** White-label operators have no access to underlying GitHub repositories, backend source code, or infrastructure credentials.
2. **Infrastructure Secrets:** AWS KMS master keys, OpenAI API credentials, database passwords, and server configuration remain strictly segregated in AWS Secrets Manager.
3. **Data Boundary:** White-label administrators can only view sub-tenants explicitly created under their white-label account. They cannot query or inspect other partners' or tenants' records.
4. **Super Admin Kill Switch:** Cloud Current International Limited retains the master authority to instantly suspend (`status = 'suspended'`) any white-label account that violates terms of service.

# PHASE 10: ENTERPRISE SAAS SYSTEM ARCHITECTURE

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Architecture:** Multi-Tenant Modular Monolith with Asynchronous Worker Queues  

---

## 1. High-Level Architecture Overview

FlowReach AI's Phase 10 monetisation and administrative architecture integrates deeply with existing system modules while maintaining strict tenant isolation, financial accuracy, and role separation:

```mermaid
graph TD
    ClientWeb[Web Client: React + TypeScript]
    AdminWeb[Super Admin Console: /platform-admin]
    PublicWeb[Public Pricing: /pricing]
    CustomerWeb[Customer Billing: /billing]

    ClientWeb --> PublicWeb
    ClientWeb --> CustomerWeb
    ClientWeb --> AdminWeb

    SubGraphAPI[FlowReach AI API Modular Monolith: NestJS]
    PublicWeb -->|Unauthenticated| SubGraphAPI
    CustomerWeb -->|JWT + TenantGuard| SubGraphAPI
    AdminWeb -->|JWT + SuperAdminGuard| SubGraphAPI

    subgraph API_Billing_Module [Billing Module]
        BillingCtrl[BillingController]
        AdminCtrl[PlatformAdminController]
        WebhookCtrl[PaymentWebhookController]
        
        SubService[SaasSubscriptionService]
        PlanService[SaasPlanService]
        EntitlementService[SaasEntitlementService]
        UsageService[SaasUsageMeteringService]
        InvoiceService[SaasInvoiceService]
        PaymentService[SaasPaymentService]
        AnalyticsService[SaasAnalyticsService]
        
        GatewayFactory[PaymentGatewayFactory]
        PaystackAdapter[PaystackAdapter]
        StripeAdapter[StripeAdapter]
    end

    BillingCtrl --> SubService
    BillingCtrl --> UsageService
    BillingCtrl --> InvoiceService
    BillingCtrl --> PaymentService

    AdminCtrl --> PlanService
    AdminCtrl --> EntitlementService
    AdminCtrl --> AnalyticsService

    WebhookCtrl --> PaymentService
    PaymentService --> GatewayFactory
    GatewayFactory --> PaystackAdapter
    GatewayFactory --> StripeAdapter

    subgraph Worker_Subsystem [Background Workers: BullMQ + Redis]
        SubProcessor[SaasSubscriptionProcessor]
    end

    subgraph Database_Tier [PostgreSQL Database]
        DB_Plans[(saas_plans)]
        DB_Subs[(saas_subscriptions)]
        DB_Ledger[(saas_usage_ledger)]
        DB_Summaries[(saas_usage_summaries)]
        DB_Invoices[(saas_invoices)]
        DB_Payments[(saas_payments)]
        DB_Webhooks[(saas_payment_webhook_events)]
        DB_Costs[(saas_operating_costs)]
    end

    API_Billing_Module --> Database_Tier
    Worker_Subsystem --> Database_Tier
```

---

## 2. Core Architectural Pillars

### 2.1 Multi-Tenant Isolation
All billing ledger entries, summaries, subscriptions, and invoices contain an immutable `organisationId` foreign key. In customer-facing endpoints, `TenantGuard` and `@CurrentTenant()` ensure that no tenant can inspect or modify another organization's billing data.

### 2.2 Super Administrator vs. Organization Administrator
- **Super Administrator (`User.isSuperAdmin = true`):** Platform owners at Cloud Current International Limited operate across all tenants, controlling pricing plans, global entitlements, operating costs, and revenue reports.
- **Organization Administrator (`Role = 'admin'`):** Authorized to manage subscription tiers, billing contacts, payment methods, and invoices strictly within their tenant boundaries.

### 2.3 Decimal Standard for Financial Integrity
In adherence to GAAP/IFRS standards, floating-point representations are strictly forbidden. All monetary figures utilize PostgreSQL's arbitrary-precision `NUMERIC`/`DECIMAL` formats:
- Pricing and Invoice Totals: `DECIMAL(15, 2)`
- Unit Rates: `DECIMAL(10, 4)` or `DECIMAL(10, 6)`
- Resource Usage Quantities: `DECIMAL(15, 4)`

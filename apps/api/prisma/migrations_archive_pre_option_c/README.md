# Archived Pre-Option-C Prisma Migrations (Historical Reference Only)

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Archived Under:** Phase 22 Option C — Consolidated Stage 1–6 Baseline Reconstruction  
**Date:** 1 December 2026  

## Why These 12 Migrations Were Archived

Forensic analysis (Stages 7.11A and 7.11B) proved two fatal defects (`MIG-02`) prevented clean fresh-install PostgreSQL deployment using this historical folder set:
1. Phases 1–20 had no Prisma SQL migrations in the repository (`prisma db push` origin), causing Phase 21/22 incremental migrations to fail on fresh PostgreSQL databases.
2. Lexical sorting placed `20261129_phase_22_stage_5_1_2_refund_idempotency` before `20261129_phase_22_stage_5_payment_gateway` (`5_1` < `5_p`), referencing `"payment_refunds"` before creation.

Per explicit Owner authorization for **Option C**, all schema state through Phase 22 Stage 6 (Models 1–366) is now consolidated in:
`apps/api/prisma/migrations/20261129235959_phase_22_stage_6_consolidated_baseline/migration.sql`

The additive Stage 7 migration (`20261130_phase_22_stage_7_tax_compliance/migration.sql`) remains untouched and pending as the second migration in `apps/api/prisma/migrations/`.

> **WARNING:** Do **NOT** copy these archived migrations back into `apps/api/prisma/migrations/` for new deployments. They are preserved here strictly for forensic audit continuity.

## Archived Migration Manifest & SHA-256 Checksums

| # | Archived Migration Folder | Size (Bytes) | Verified SHA-256 |
| :---: | :--- | ---: | :--- |
| 1 | `20261125_phase_21_enterprise_workflows` | 25027 | `72474E77127D5BEFCCBAA937F92137A7A7A559E2D304127C8693EDF8748EED59` |
| 2 | `20261126_phase_21_stage_10_ai_workflow_intelligence` | 13448 | `43F8BE40D57B416FB9FC2BA089CE99ABAEBC85599B3826F95A4B7604B6FC0D15` |
| 3 | `20261126_phase_21_stage_7_rules_decisions` | 7540 | `EFB88DAE8C270989FAABA2A3E227EC5F99E94AEE74F59EE4CF4908E371906ACB` |
| 4 | `20261126_phase_21_stage_8_distributed_saga` | 7881 | `97699FB0C59473F23F5A37CFA8FA5ADE7B6358F746A3FAF0E7947598EAB38B1F` |
| 5 | `20261126_phase_21_stage_9_human_approvals_sla` | 12620 | `AE74940FDF4C9F3CCA72D7D0D89FB1069F16DA64DA16BBFB4C749DD9E0E3CCFD` |
| 6 | `20261127_phase_21_stage_13_workflow_marketplace` | 14968 | `64E50346ED50C72B954F57070A819253C23DABDC6384190FE3C0A0BCB32BA0DA` |
| 7 | `20261127_phase_22_stage_2_commercial_customer` | 5794 | `2F940F663D60E6DCFA2F9F6C13E6FEB69301B62B436DFD3086BE14D3B83BC334` |
| 8 | `20261127_phase_22_stage_3_commercial_catalogue` | 8940 | `367C0127D0E5A2FD3AC555FF419FAD65AFA959389D7D67481783FFFAD9DBC59A` |
| 9 | `20261127_phase_22_stage_4_subscription_lifecycle` | 14381 | `A526FD58B2673012471D94BF37F9AC6EA3867CEE11D672FC9DEA57BCA748B355` |
| 10 | `20261129_phase_22_stage_5_1_2_refund_idempotency` | 305 | `EBA4E75FBF9939B276F43F2E24AE958CA310A1FCEDAC1E5A2B6307B2D928AC67` |
| 11 | `20261129_phase_22_stage_5_payment_gateway` | 12265 | `5C0523DE6DD77C8C5ABD7B5F3D9518828F8DC446DBFA8AF526AF599A5EFCC099` |
| 12 | `20261130_phase_22_stage_6_customer_billing` | 11880 | `A6EE201A280E98F568BAD111D29FD5AB3EE1809D1BF7FAD88331C26CDF3D8DB4` |

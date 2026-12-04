---
doc_id: FR-DOC-HC-0007
title: "Common Error Codes, Workarounds & Known Limitations"
category: "troubleshooting"
audience: ["ORG_OWNER", "ORG_ADMIN", "FINANCE_ADMIN", "MANAGER", "SALES_REP", "STAFF"]
product_version: "2.22.0"
feature_status: "A"
last_verified: "2026-12-04"
keywords: ["troubleshooting", "faq", "401", "403", "404", "lockout", "portal", "self-service", "mobile", "pwa", "wsl"]
related_routes: ["/login", "/self-service", "/workflows/designer", "/support", "/global-saas"]
---

# Common Error Codes, Workarounds & Known Limitations

> **Document Reference:** `FR-DOC-HC-0007` | **Product Version:** `2.22.0` | **Status:** `Verified (A)`

## Quick Fix Reference
- **`401 Unauthorized` after 15 minutes idle:** Access JWT expired cleanly — save drafts frequently and re-authenticate at `/login`.
- **Account locked after 5 failed passwords:** Wait 15 minutes for automatic brute-force unlock or reset via `/forgot-password`.
- **`403 Forbidden` on a Sidebar link:** The Sidebar renders all 15 sections unconditionally while backend RBAC blocks unauthorized roles — stick to your assigned department sections.
- **Wrong page on Sidebar `Self-Service Portal`:** Navigate directly to `/self-service` (Sidebar `/portal` hits the Phase 8 public portal).
- **`Cannot GET /api/v1/...` 404 on Phase 22 admin/portal pages:** Known `LIM-API-01` double-prefix routing issue awaiting Engineering cleanup; confirm mounted routes in `/api/docs`.
- **Where is the mobile app?** Install the FlowReach AI Web PWA from Safari/Chrome; native iOS/Android store builds (`apps/mobile`) are pre-release.

**Full Guide:** [Troubleshooting and FAQ Guide](../../06-training-and-support/TROUBLESHOOTING_AND_FAQ_GUIDE.md)

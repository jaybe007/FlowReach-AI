---
doc_id: FR-DOC-HC-0003
title: "Connecting Telegram, WhatsApp Cloud API & SMTP Email"
category: "channels"
audience: ["ORG_OWNER", "ORG_ADMIN", "MANAGER", "SALES_REP"]
product_version: "2.22.0"
feature_status: "B"
last_verified: "2026-12-04"
keywords: ["telegram", "whatsapp", "smtp", "email", "inbox", "campaigns", "channels", "botfather"]
related_routes: ["/settings/telegram", "/admin/telegram", "/inbox", "/campaigns", "/communication/channels"]
---

# Connecting Telegram, WhatsApp Cloud API & SMTP Email

> **Document Reference:** `FR-DOC-HC-0003` | **Product Version:** `2.22.0` | **Status:** `Deployment Verification Pending (B)`

## Linking Telegram Bots
- **Admins (`bots:manage`):** Register your `@BotFather` token in **Telegram Assistant** -> **Bot Administration** (`/admin/telegram`), encrypted at rest with fail-closed `TELEGRAM_CRYPTO_KEY`.
- **Team Members (`bots:read`):** Generate a one-time linking token in **Telegram Connect** (`/settings/telegram`) to receive CRM notifications inside Telegram.

## Multichannel Outreach & Unified Inbox
- Configure verified SMTP Email (`nodemailer`, with SPF/DKIM/DMARC & `List-Unsubscribe`) and **Meta WhatsApp Cloud API (v20.0)** under **Multichannel Engagement** -> **Channel Integrations** (`/communication/channels`).
- Run live email/WhatsApp sequences in **Outreach Campaigns** (`/campaigns`) and manage two-way replies in **Unified Inbox** (`/inbox`). *(Note: Phase 20 `/marketing` bulk dispatch currently simulates sends; use `/campaigns` for live SMTP/WhatsApp outreach.)*

**Full Guide:** [Customer User Manual](../../02-customer-guides/CUSTOMER_USER_MANUAL.md#6-pillar-2--telegram-assistant--multichannel-engagement)

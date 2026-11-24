# FlowReach AI — Phase 18: Internationalisation (i18n) & Localisation (l10n) Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 18 — Global Enterprise Multi-Tenant Management  
**Document Reference:** `docs/PHASE_18_INTERNATIONALISATION_GUIDE.md`  

---

## 1. Executive Summary

Global enterprise deployment requires seamless adaptation to local languages, number systems, date formats, currencies, and reading directions. 

Phase 18 establishes the **Internationalisation & Regionalisation Architecture** across web dashboard, mobile applications, and backend communication services.

---

## 2. Multi-Language Framework & Locale Negotiation

### 2.1 Language Support Architecture
- **Primary / Default Language:** English (`en-US`, `en-GB`, `en-NG`).
- **Expansion Languages:**
  - French (`fr-FR`, `fr-CA`, `fr-SN`)
  - Spanish (`es-ES`, `es-MX`)
  - Portuguese (`pt-BR`, `pt-PT`)
  - Arabic (`ar-AE`, `ar-SA` with Right-to-Left RTL typography)
- **Locale Resolution Order:**
  1. User Profile Explicit Preference (`user.settings.locale`)
  2. Organisation Workspace Default (`organisation.settings.locale`)
  3. HTTP `Accept-Language` header
  4. Global Fallback (`en-US`)

---

## 3. Localised Formatting Standards

### 3.1 Date & Time Formatting
Never assume a user's timezone from their organisation's registration country. A London-headquartered company may have remote sales representatives working in Lagos (`UTC+1`) or Dubai (`UTC+4`).
- **Storage:** All database timestamps stored in UTC (`ISO 8601`).
- **Display Formatting:** Resolved using client browser / device timezone:
  - *US Format:* `MM/DD/YYYY, h:mm A`
  - *UK / Nigeria / Europe Format:* `DD/MM/YYYY, HH:mm`
  - *ISO Standard:* `YYYY-MM-DD HH:mm:ss`

### 3.2 Currency & Number Formatting
All numeric values are rendered using standard Intl APIs (`Intl.NumberFormat`):
- USD: `$1,248.50`
- EUR: `1.248,50 €`
- GBP: `£1,248.50`
- NGN: `₦1,248,500.00`

---

## 4. Right-to-Left (RTL) Layout Support

For Middle Eastern markets (UAE, Saudi Arabia):
- FlowReach AI's Tailwind design system utilizes bidirectional logical properties (`ps-`, `pe-`, `start-`, `end-`) instead of hardcoded `pl-` or `pr-`.
- When an Arabic locale is active, `<html dir="rtl">` is set dynamically, mirroring sidebars, icons, and table alignments.

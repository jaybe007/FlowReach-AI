# FlowReachAI - Enterprise UI/UX Design System & Experience Architecture

**Document Reference:** CC-UIUX-012  
**Project Owner:** Cloud Current International Limited  
**Design Standards:** Modern Enterprise B2B SaaS (Linear / Stripe aesthetic)  
**Accessibility:** WCAG 2.1 Level AA Compliant  
**Status:** Approved for Architectural Baseline  

---

## 1. Design Philosophy & Aesthetic Identity

FlowReachAI’s user interface is engineered for **speed, density, elegance, and zero visual clutter**. It adopts the design aesthetics of modern high-velocity platforms like Linear, Stripe, and Vercel—characterized by:
- Deep obsidian dark backgrounds with crisp border micro-interactions.
- Accessible, clean typography designed for dense data scanning.
- Instant keyboard shortcuts (`Cmd+K` / `Ctrl+K` Command Bar).
- Sub-50ms optimistic UI updates with fluid transitions.

---

## 2. Design Tokens & Visual Hierarchy

### 2.1 Color System (Tailwind CSS Tokens)

```javascript
// tailwind.config.js - Enterprise Palette
module.exports = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef2ff',
          100: '#e0e7ff',
          500: '#6366f1', // Primary Indigo
          600: '#4f46e5', // Primary Brand CTA
          700: '#4338ca',
        },
        surface: {
          50: '#f8fafc',
          100: '#f1f5f9',
          800: '#1e293b',
          900: '#0f172a', // Main Dark Canvas
          950: '#020617', // Sidebar & Modal Obsidian
        },
        accent: {
          cyan: '#06b6d4',
          emerald: '#10b981', // Success / Lead Won
          amber: '#f59e0b',   // Warning / Pending Handoff
          rose: '#f43f5e',    // Lost / DNC / Error
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      }
    }
  }
}
```

---

## 3. Information Architecture & Navigation

The layout follows a persistent **2-Tier Navigational Hierarchy**:

```
+---------------------------------------------------------------------------------------+
| [LOGO: FlowReachAI]   [Tenant: Acme Energy v]    [Search Cmd+K]    [Alerts 3] [User v]|
+-------------------+-------------------------------------------------------------------+
|  MAIN NAVIGATION  |  WORKSPACE HEADER (Breadcrumbs, Primary CTA, Page Actions)        |
|                   +-------------------------------------------------------------------+
|  [Dashboard]      |                                                                   |
|  [Lead Discovery] |                                                                   |
|  [CRM Pipelines]  |                                                                   |
|  [Live Chat Box]  |                     MAIN PAGE CONTENT AREA                        |
|  [Telegram Bots]  |          (Responsive Grid, Virtualized Data Tables,               |
|  [Airtable Sync]  |                    Interactive Kanban Boards)                     |
|  [Workflows]      |                                                                   |
|  [Analytics]      |                                                                   |
|  [Team & RBAC]    |                                                                   |
|  [Billing]        |                                                                   |
|  [Settings]       |                                                                   |
|                   |                                                                   |
|  [SUPER ADMIN *]  |                                                                   |
+-------------------+-------------------------------------------------------------------+
```

---

## 4. Key View Layouts & User Experience Flows

### 4.1 Omnichannel Live Chat & Telegram Inbox (3-Column Layout)
Designed for sales reps to manage high volumes of inbound Telegram chats with zero context switching:
1. **Left Column (Chat List):** Filterable list of conversations (All, Unassigned, Pending Human Escalation, Closed) with real-time unread badges and snippet previews.
2. **Center Column (Active Chat Feed):** Full chronological message stream showing customer messages, AI responses (highlighted with bot pill), agent messages, and system events. Includes a message input bar with canned responses and an instant "Takeover / Hand Back to Bot" toggle button.
3. **Right Column (Lead 360 Drawer):** Live contact info, stage dropdown, lead score meter, custom field editor, and quick actions ("Schedule Follow-up", "Push to Airtable").

### 4.2 Lead Discovery Studio (Split Map & Data Grid)
- **Top Bar:** Search keyword, location autocomplete, radius slider, minimum rating filter, and "Run Discovery Search" CTA.
- **Split View:** Interactive Map (Google Maps / Mapbox) displaying color-coded pins for discovered businesses alongside a high-density, sortable TanStack table.
- **Bulk Action Toolbar:** Select multiple leads -> "Import to CRM", "Export to CSV", or "Trigger Qualification Sequence".

### 4.3 CRM Kanban Pipeline
- Drag-and-drop column board powered by `@hello-pangea/dnd` or `dnd-kit`.
- Cards display business name, lead score badge, assigned rep avatar, and days in current stage.
- Optimistic drag updates with background synchronization to `PATCH /api/v1/crm/leads/:id`.

### 4.4 Airtable Visual Mapping Canvas
- Two vertical columns connected by visual SVG Bezier curves or interactive dropdown selectors.
- Left: FlowReach standard fields & custom fields.
- Right: Airtable base columns introspected live from the selected table.
- Validation badges indicate data type match (e.g. green check for `E.164 Phone` -> `Airtable Phone Field`).

### 4.5 SuperAdmin Command Center
- High-level telemetry cards: Total ARR/MRR, Active Tenants, Total Telegram Bots Connected, Platform AI Tokens Ingested this month.
- Master Tenant Grid with one-click actions: "View Limits", "Adjust Quotas", "Impersonate Workspace", "Suspend Account".
- Plan Editor matrix allowing live price adjustments across NGN, USD, GBP, AUD, and CAD.

---

## 5. Responsive Design & Accessibility Standards

- **Screen Sizes:** Optimized for Desktop ($1440\text{px}+$), Laptop ($1024\text{px} - 1439\text{px}$), and Tablet ($768\text{px} - 1023\text{px}$). Mobile viewports ($< 768\text{px}$) present a streamlined inbox and lead inspection view.
- **Keyboard Navigation:** Full accessibility via Tab navigation, Escape key modal dismissals, and a global Command Menu (`Cmd+K` / `Ctrl+K`) for jumping between pages, finding leads, or toggling dark mode.
- **Screen Reader Support:** Semantic HTML5 elements (`<main>`, `<nav>`, `<aside>`, `<header>`), descriptive `aria-label` attributes on icon-only buttons, and ARIA live regions for incoming chat alerts.

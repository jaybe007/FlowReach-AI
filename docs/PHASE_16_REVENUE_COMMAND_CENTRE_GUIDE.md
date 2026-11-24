# Phase 16: Enterprise Revenue Command Centre User Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Web Console:** `apps/web/src/pages/EnterpriseRevenueCommandCenterPage.tsx` (`/revenue`)  
**Mobile Screen:** `apps/mobile/src/screens/RevenueCommandScreen.tsx`  

---

## 1. Web Console Architecture & Tab Guide

The Enterprise Revenue Command Centre provides a single unified workspace for revenue executives, sales leaders, account managers, and operations teams. Accessible via `/revenue` or through the main sidebar navigation under **Sales & Deal Operations**, the centre features 14 specialized tabs:

```
[Overview] [Lifecycle] [Closing Agent] [Next Best Actions] [Onboarding]
[Engagement] [Expansion] [Renewals] [Leakage] [Sales Performance]
[Territories] [Sales Activities] [Automation Rules] [Audit & Governance]
```

### 1.1 Tab Breakdown

| Tab # | Tab Identifier | Tab Name | Primary Purpose & Key Features |
| :---: | :--- | :--- | :--- |
| **1** | `overview` | Overview & Metrics | Real collected MRR, ARR, NRR, GRR, CAC, LTV, ARPU, and pipeline segregation banner |
| **2** | `lifecycle` | Customer Lifecycle | 13-stage customer distribution chart, stage velocity, and transition history |
| **3** | `closing` | Closing Agent | Opportunity win readiness score, buying signals, objections, and draft follow-ups |
| **4** | `nba` | Next Best Actions | Prioritized commercial action queue with evidence cards and one-click completion |
| **5** | `onboarding` | Onboarding Radar | Customer time-to-value trackers, task checklist completion, and delay alerts |
| **6** | `engagement`| Engagement Hub | Omnichannel interaction timeline (Web, Telegram, WhatsApp, Email) and scoring |
| **7** | `expansion` | Expansion & Upsell | Advisory expansion proposals based on quota consumption and health scores |
| **8** | `renewals` | Renewal Operations | 90/60/30 day contract renewal radar and multi-year rate lock agreements |
| **9** | `leakage` | Revenue Leakage | Detection of past-due invoices, unbilled compute, and rogue discount anomalies |
| **10** | `performance`| Sales Performance | Quota attainment progress bars, rep leaderboards, and pacing analytics |
| **11** | `territories`| Territories | Geographic and vertical market allocation matrices and rep assignments |
| **12** | `activities` | Activity Ledger | Unified log of calls, meetings, demos, and presentations with velocity weights |
| **13** | `automation` | Automation Rules | Trigger-condition-action rule builder for autonomous revenue workflows |
| **14** | `audit` | Audit & Safety | Immutable execution logs, safety circuit breakers, and rate limit telemetry |

---

## 2. Mobile Revenue Command Centre

For field executives and account representatives on mobile devices, `apps/mobile/src/screens/RevenueCommandScreen.tsx` provides an optimized React Native console:
- **Instant Metrics:** Real-time MRR, ARR, NRR, and ARPU summary cards.
- **Segmented Controls:** Seamless toggling between Metrics, Lifecycle, Actions, Leakage, and Onboarding.
- **Action Execution:** One-tap completion of Next Best Actions with immediate CRM audit synchronization.
- **Leakage Remediation:** Immediate remediation trigger for past-due balances.
- **Onboarding Radar:** Visual progress bars with automated delay status indicators.

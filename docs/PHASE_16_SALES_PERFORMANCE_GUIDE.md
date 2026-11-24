# Phase 16: Sales Team Performance & Quota Optimization Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Module:** Sales Management Service (`SalesManagementService`)  
**Database Tables:** `sales_quota_allocations`, `sales_activities`, `sales_opportunities`  

---

## 1. Performance Engine Overview

Sustainable revenue growth requires visibility into individual and team sales execution. The Sales Performance Engine tracks:
1. **Quota Attainment:** Realized contract value against assigned periodic targets.
2. **Activity Velocity:** Volume and conversion efficiency of calls, meetings, demos, and proposals.
3. **Pacing & Pipelining:** Daily run-rate needed to achieve 100% quota attainment before period close.

---

## 2. Quota Pacing & Attainment Metrics

For a given sales representative in an active fiscal quarter ($T$ days total, $t$ elapsed days):

$$\text{PacingPercentage} = \frac{\text{AttainedAmount}}{\text{TargetAmount} \times \left(\frac{t}{T}\right)} \times 100\%$$

- **Pacing $\ge 100\%$:** Ahead of target (Green pacing indicator).
- **Pacing $80\% - 99\%$:** On track with moderate risk (Amber pacing indicator).
- **Pacing $< 80\%$:** Behind target; requires coaching and pipeline injection (Red pacing indicator).

---

## 3. Activity Conversion Ratios

The engine computes historical conversion efficiency across deal stages:

```
[Calls / Outbound] ──> [Meetings Booked] ──> [Product Demos] ──> [Proposals Sent] ──> [Closed Won]
      100                   24                     14                  8                   5
   (Baseline)             (24%)                  (58%)               (57%)               (62.5%)
```

Representatives whose conversion efficiency drops below team benchmarks in specific stages receive targeted coaching recommendations via Next Best Action.

---

## 4. Leaderboard & Recognition Mechanics

The Enterprise Revenue Command Centre surfaces a live sales leaderboard featuring:
- Attained ARR / MRR ($)
- Quota Realisation (%)
- Closed Deals Count
- Average Deal Size ($)
- Sales Velocity (Days from lead creation to closed won)

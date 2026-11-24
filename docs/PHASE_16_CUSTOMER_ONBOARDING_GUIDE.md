# Phase 16: Customer Onboarding Automation & Delay Detection Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Module:** Customer Onboarding Service (`CustomerOnboardingService`)  
**Database Tables:** `customer_onboarding_records`, `customer_onboarding_tasks`  

---

## 1. Onboarding Objective & Time-to-Value (TTV)

Customer onboarding is the pivotal bridge between deal closing and long-term retention. The `CustomerOnboardingService` automates:
1. Structured milestone generation upon contract signing (`status = 'onboarding'`).
2. Checklist task tracking across technical implementation, data migration, and user training.
3. Real-time progress computation and target go-live date monitoring.
4. Automated delay detection and alerting before deadlines are breached.

---

## 2. Onboarding Task Structure & Progress Calculation

An onboarding project consists of sequential implementation phases:
1. **Kickoff & Architecture Review:** Integration scope, API credentials, and webhook endpoints.
2. **Channel Configuration:** Setup of Telegram Bot tokens, WhatsApp Business API, and SMTP/SES email relays.
3. **Data Import & Lead Sync:** Migration of existing customer records, CRM deduplication, and tag mapping.
4. **Agent & Workflow Configuration:** Deployment of conversational AI agents and automated approval policies.
5. **Go-Live Verification:** End-to-end multi-channel test message dispatch and executive sign-off.

### 2.1 Progress Percentage Calculation
$$\text{ProgressPercent} = \text{round}\left(\frac{|\{t \in \text{Tasks} \mid t.\text{status} = \text{'completed'}\}|}{|\text{Tasks}|} \times 100\%\right)$$

---

## 3. Automated Delay Detection Logic

A project is automatically flagged with `isDelayed = true` if:
1. `record.status === 'blocked'` OR `record.status === 'stalled'`
2. `record.targetCompletionDate < CurrentTimestamp` AND `record.status !== 'completed'`

```typescript
const isDelayed =
  r.status === 'blocked' ||
  r.status === 'stalled' ||
  (r.targetCompletionDate ? r.targetCompletionDate < now && r.status !== 'completed' : false);
```

### Delay Mitigation Actions
When a project is flagged as delayed:
- An immediate high-priority Next Best Action is dispatched to the assigned Customer Success Manager.
- An alert is displayed on both the Web Revenue Command Centre and Mobile Revenue Screen.
- An automated check-in email draft is prepared for the customer's technical lead.

---

## 4. Graduation & Transition to Active Adoption

Upon completion of 100% of onboarding tasks:
1. The onboarding project status transitions to `completed`.
2. The customer's lifecycle stage transitions from `onboarding` to `active_customer` via `CustomerLifecycleService.recordTransition`.
3. An audit record is committed to `CustomerLifecycleEvent`.
4. Automated health tracking begins in `CustomerHealthHistory`.

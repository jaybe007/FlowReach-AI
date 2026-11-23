# PHASE 10: SUBSCRIPTION LIFECYCLE MANAGEMENT & PRORATION ENGINE

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  

---

## 1. Subscription State Machine

FlowReach AI subscriptions transition through defined states throughout their customer lifecycle:

```mermaid
stateDiagram-v2
    [*] --> draft : Initial Organisation Creation
    draft --> trial : Plan Selected (Trial Included)
    draft --> pending_payment : Plan Selected (No Trial)
    trial --> active : Payment Method Succeeded / Trial Converted
    trial --> expired : Trial Concluded (No Card Stored)
    pending_payment --> active : Gateway Payment Succeeded
    active --> active : Cycle Renewal Succeeded
    active --> past_due : Renewal Payment Failed
    past_due --> active : Dunning Retry Succeeded
    past_due --> grace_period : 3 Days Grace Period Active
    grace_period --> active : Manual / Auto Payment Succeeded
    grace_period --> suspended : Grace Period Expired
    suspended --> active : Account Settle & Reactivate
    active --> cancelled : User / Admin Cancellation
    trial --> cancelled : User Cancellation
    cancelled --> [*]
    expired --> [*]
```

---

## 2. Subscription Status Definitions

| Status | Description | System Behavior & Entitlements |
| :--- | :--- | :--- |
| `draft` | Organization registered; awaiting plan selection | Base Free entitlements applied |
| `trial` | 14-day zero-risk trial active | Full plan features active; no charge until trial ends |
| `active` | Paid subscription in good standing | Full plan features and metered allowances active |
| `pending_payment` | Paid plan selected; awaiting gateway checkout | Temporary access pending transaction verification |
| `past_due` | Recurring charge failed on billing anniversary | System sends failure alert; automated dunning begins |
| `grace_period` | 3 to 7 days grace window after payment failure | Service remains uninterrupted; urgent notices dispatched |
| `suspended` | Grace window elapsed without payment | Write operations restricted; read-only access |
| `cancelled` | Subscription cancelled by tenant or administrator | Remains active until `currentPeriodEnd`, then expires |
| `expired` | Trial or cancelled period concluded | Entitlements downgraded to Free Starter tier |

---

## 3. Proration Calculation Engine

When an organization upgrades or downgrades plans mid-cycle, FlowReach AI computes exact unused credit proration:

$$\text{Days Remaining} = \max(0, \text{currentPeriodEnd} - \text{now})$$
$$\text{Total Cycle Days} = \max(1, \text{currentPeriodEnd} - \text{currentPeriodStart})$$
$$\text{Unused Credit} = \left(\frac{\text{Days Remaining}}{\text{Total Cycle Days}}\right) \times \text{Current Price}$$
$$\text{Prorated Due} = \max(0, \text{New Plan Amount} - \text{Unused Credit})$$

### Example Calculation:
1. Customer is on the **Starter Plan** (\$49.00/month).
2. Exactly 15 days into a 30-day billing cycle (15 days remaining), they upgrade to the **Professional Plan** (\$149.00/month).
3. Unused credit from Starter Plan = $\frac{15}{30} \times \$49.00 = \$24.50$.
4. Prorated amount due today = $\$149.00 - \$24.50 = \$124.50$.
5. An invoice for \$124.50 is generated and charged immediately, resetting the billing cycle anniversary to today.

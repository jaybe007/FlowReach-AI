# Phase 17: Data Mapping & Transformation Engine Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Module:** Data Transformation Engine  
**Database Table:** `integration_transformation_rules`  

---

## 1. Engine Objective & Overview

External applications represent business concepts using divergent data models, property keys, date conventions, and currency formats. The Data Mapping and Transformation Engine provides a declarative, schema-driven bridge between third-party payloads and FlowReach AI entities.

---

## 2. Transformation Types & Operators

| Transformation Type | Description | Example Transformation |
| :--- | :--- | :--- |
| `direct` | Exact copy of source field to target field | `email` &rarr; `email` |
| `type_cast` | Converts between string, integer, float, boolean | String `"45000.50"` &rarr; Decimal `45000.50` |
| `date_iso` | Normalizes unix timestamps or regional dates to ISO-8601 | Unix `1732448520` &rarr; `"2026-11-24T11:42:00.000Z"` |
| `currency_convert`| Normalizes currency using real-time exchange rates | `NGN 750,000` &rarr; `USD 500.00` |
| `enum_map` | Maps external statuses to internal state machine | Salesforce `"Closed Won"` &rarr; FlowReach `"verbal_win"` |
| `expression` | Evaluates string templates or concatenated properties | `"{firstName} {lastName}"` &rarr; `contactName` |

---

## 3. Data Model (`IntegrationTransformationRule`)

```prisma
model IntegrationTransformationRule {
  id                   String   @id @default(uuid())
  organisationId       String   @map("organisation_id")
  providerKey          String   @map("provider_key")
  sourceEntity         String   @map("source_entity")
  targetEntity         String   @map("target_entity")
  sourceField          String   @map("source_field")
  targetField          String   @map("target_field")
  transformationType   String   @default("direct")
  transformationParams Json     @default("{}")
  defaultValue         String?  @map("default_value")
  isRequired           Boolean  @default(false)
  isActive             Boolean  @default(true)
  createdAt            DateTime @default(now())
  updatedAt            DateTime @updatedAt

  @@unique([organisationId, providerKey, sourceEntity, targetEntity, sourceField, targetField])
  @@index([organisationId, providerKey, isActive])
  @@map("integration_transformation_rules")
}
```

Administrators can preview transformed output payloads in the Web Console before activating automated sync.

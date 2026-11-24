# FlowReach AI – Phase 13 Database Migration Guide
## Safe Expand-and-Contract Migrations, Schema Versioning & Zero-Downtime Releases

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 13 – Enterprise Deployment & Production Operations  
**ORM:** Prisma ORM / PostgreSQL 16  

---

## 1. Zero-Downtime Migration Philosophy

In a rolling deployment, both the **old application version (N-1)** and **new application version (N)** run simultaneously for several minutes. Therefore:

> **All production schema migrations MUST be backward-compatible with running application versions.**

---

## 2. Expand-and-Contract Pattern

When modifying or deprecating existing columns:

### Phase 1: Expand (Release N)
- Add the new column as nullable or with a default value:
  ```prisma
  // Adding new column without breaking N-1
  newEmail String? @map("new_email")
  ```
- Application writes to both `email` and `newEmail`, but reads from `email`.

### Phase 2: Backfill (Background Worker)
- Asynchronous BullMQ worker copies data from old column to new column across all existing tenant records.

### Phase 3: Contract (Release N+1)
- Switch application to read and write exclusively from `newEmail`.
- Safe to drop the old column in a future scheduled maintenance window.

---

## 3. Migration Commands & Execution

### Developing Migrations Locally
```bash
npx prisma migrate dev --name add_feature_column --schema=apps/api/prisma/schema.prisma
```

### Applying Migrations in Staging & Production
In automated CI/CD pipelines, migrations are executed using `prisma migrate deploy`, which applies pending SQL scripts without resetting or deleting historical data:

```bash
npx prisma migrate deploy --schema=apps/api/prisma/schema.prisma
```

---

## 4. Forbidden Migration Practices

1. **NEVER** run `prisma db push` in production (can cause irreversible data loss).
2. **NEVER** drop a column or table in the same release where the application code stops using it.
3. **NEVER** add a non-nullable column without a default value to a table with existing rows.

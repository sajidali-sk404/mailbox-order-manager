# Mailbox Order Manager

> Demo video: [placeholder-link] (record after `npm run dev` + `npm run worker`)

Internal tool for selling pre-warmed Google/Microsoft mailboxes. Stack: Next.js App Router, TypeScript, PostgreSQL, Prisma, zod, Vitest, Tailwind.

## Seed logins

| Role | Email | Password |
|---|---|---|
| Admin | admin@example.com | password123 |
| Customer | alice@example.com | password123 |
| Customer | bob@example.com | password123 |

## One-command setup

```bash
# 1. Start Postgres (Docker)
docker compose up -d

# 2. Copy env
cp .env.example .env
    DATABASE_URL="postgresql://postgres:your-password@localhost:5432/mailbox"
    SESSION_SECRET="234567890678997654345678654567856678564562234"

# 3. Create schema + seed
npx prisma migrate dev
npx prisma db seed

# 4. Start the app
npm run dev

# 5. Start the worker (run twice safely)
npm run worker

# 6. Run tests
npm test
```

Open http://localhost:3000. Sign in as a customer or admin.

## What you can demo

- Customer creates an order → watches PENDING → PROVISIONING → ACTIVE or FAILED (auto-refresh).
- Admin lists all orders, filters by status/provider, paginates, views the audit log, and retries FAILED orders.
- Two `npm run worker` processes at once never process the same order twice (FOR UPDATE SKIP LOCKED).
- Invalid status transitions are rejected (HTTP 409); every transition is in the audit log.

## Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Next.js dev server |
| `npm run worker` | Background worker (Postgres queue) |
| `npm test` | Vitest |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Type check |
| `npx prisma migrate dev` | Create/apply migrations |
| `npx prisma db seed` | Seed users |

## Project layout

```
src/app/            # pages, route handlers, thin UI
src/server/domain/  # pure state machine (no DB/HTTP)
src/server/services/# business rules + transactions
src/server/repositories/  # only Prisma access
src/server/providers/     # MailboxProvider strategies + factory
src/server/worker/        # DB queue claim + process loop
src/server/http/          # zod schemas, error mapper, auth
prisma/schema.prisma      # User, Order, Mailbox, AuditLog
```

## Known limitations / scope

- No signup; users are seeded only.
- Provider is mocked (2–4s delay, ~20% failure); injectable delay/random for tests.
- No persistent demo video recorded yet (placeholder link above).
- Integration tests require a running Postgres; they skip gracefully otherwise.
- Stale-order recovery threshold is 5 minutes.
- Built within the CLAUDE.md 3–4 hour core cap; docs/tests completed after.

## Requirements met

- Idempotent order creation via unique `(userId, idempotencyKey)` constraint.
- Status transitions validated by a pure state machine; status + audit log in one transaction.
- Worker claims with `FOR UPDATE SKIP LOCKED`; two workers never double-process.
- Consistent `{ error: { code, message, details? } }` error shape.
- Customers see only their own orders; foreign IDs return 404.
- Small conventional commits; `npm test` and `tsc --noEmit` run before each commit.

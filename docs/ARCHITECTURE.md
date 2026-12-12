# Architecture — Mailbox Order Manager

## Patterns used (and where they live)

| Pattern | Location | Why chosen |
|---|---|---|
| **State Machine** | `src/server/domain/order-state-machine.ts` | Centralizes the allowed order transitions (PENDING→PROVISIONING→ACTIVE/FAILED→PENDING) in one pure, testable module with no DB/HTTP imports. Invalid transitions throw `InvalidTransitionError` (HTTP 409). |
| **Strategy + Factory** | `src/server/providers/mailbox-provider.ts` | `MailboxProvider` interface with `GoogleProvider`/`MicrosoftProvider` strategies; `createProvider()` picks one by the order's `provider` value. No provider `if` branches outside the factory. Delay and random source are injectable for deterministic, fast tests. |
| **Repository** | `src/server/repositories/` | Only place that touches Prisma (`order.repository.ts`, `user.repository.ts`). Services depend on repositories, never on Prisma directly. |
| **Service Layer** | `src/server/services/` | Business rules and transactions (`order.service.ts`, `auth.service.ts`). Route handlers call services, never repositories or Prisma. |
| **DB queue + worker** | `src/server/worker/` | Postgres is the queue (no Redis/BullMQ). Claims orders atomically with `FOR UPDATE SKIP LOCKED` in one SQL statement (`claimPendingOrder`), sets `lockedAt`/`lockedBy`, provisions mailboxes, transitions status + audit log, recovers stale `PROVISIONING` orders, and shuts down gracefully on SIGINT/SIGTERM. |
| **Idempotency Key** | `prisma/schema.prisma` + `order.service.ts` | Unique DB constraint `(userId, idempotencyKey)`; creation catches the unique violation (P2002) and returns the original order. Never "check then insert". |
| **Error Mapper** | `src/server/http/error-mapper.ts` | Central conversion of domain errors to `{ error: { code, message, details? } }` with consistent status codes (400/401/403/404/409/500). |
| **Service → Repository → Prisma** | `src/server/http/*.route.ts` → `services/` → `repositories/` | No business logic in route handlers or components. |

## Key design decisions

- **Atomic claim, not advisory locks:** `FOR UPDATE SKIP LOCKED` lets two worker processes claim disjoint orders without coordination. Proven by the concurrency integration test.
- **Status + audit in one transaction:** `transitionAndAudit` updates the order and inserts the audit row in a single `prisma.$transaction`, so state and history can never diverge.
- **404 for foreign orders:** Customers accessing another user's order get 404, not 403, so order IDs don't leak.
- **Mailbox idempotency on retry:** Mailbox rows are unique on `(orderId, index)`; retry resets FAILED/PENDING mailboxes back to PENDING instead of recreating.

## Rejected alternative

- **Redis/BullMQ for the queue:** Rejected because CLAUDE.md forbids them and Postgres `FOR UPDATE SKIP LOCKED` is sufficient for this scale, keeping ops simple (one database).

## Pure domain rule

`src/server/domain/` has no database or HTTP imports. The state machine is validated before the transaction; the transaction only persists an already-validated transition.

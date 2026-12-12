# AI Worklog

## Planning approach
I read CLAUDE.md as the source of truth, then produced a plan covering the Prisma schema, folder structure, the pure state machine + transaction, the `FOR UPDATE SKIP LOCKED` worker claim, a 15-commit phase list, and the top 5 risks. I implemented one layer at a time in the priority order CLAUDE.md specifies, running `npm test` and `npx tsc --noEmit` before every commit, and waited (in the planning turn) for approval before writing code.

## Key prompts
1. "Read CLAUDE.md fully. Produce a plan with schema, folder structure, state machine, worker claim, phase list, and top 5 risks. Wait for approval." — used to lock the design before coding.
2. "go ahead do what make it project efficient and fast" — triggered implementation.
3. "Prisma 8 CLI rejected `datasource url` in the schema; switched to Prisma 5 classic (`prisma generate` / `migrate dev` / `db seed`) matching `@prisma/client` and CLAUDE.md commands."
4. "Next.js route handlers receive `params` as a Promise in Next 15; type `withHandler` context accordingly and cast params in `[id]` routes."
5. "Eliminate every `any` to satisfy CLAUDE.md's 'No any' rule and the `no-explicit-any` lint rule."

## Times Claude Code was wrong and how I fixed it
1. **Prisma version mismatch.** The repo pinned `prisma: ^8.0.0-rc.43` with `@prisma/client: ^7.10.1` and a `prisma.config.ts` using `definePrismaConfig`. The Prisma 8 CLI rejected `prisma generate` and `datasource url`. Fix: downgraded `prisma` and `@prisma/client` to `5.22.0`, removed `prisma.config.ts`, and used the classic `schema.prisma` + `prisma generate` / `migrate dev` / `db seed` workflow that CLAUDE.md commands assume.
2. **App directory location.** I initially scaffolded API routes and pages under root `app/`, but Next.js uses `src/app/` here (existing `src/app/layout.tsx`/`page.tsx`). Fix: moved `app/api` and `app/_components` into `src/app/` and removed the root `app/`.
3. **Prisma enum casing.** The schema enum `Provider { GOOGLE MICROSOFT }` generates uppercase DB values, but the app and CLAUDE.md use lowercase `google`/`microsoft`. Fix: changed the schema and migration enum values to lowercase so Prisma types, zod, and the DB all agree.

## What I changed by hand
- Prisma 5 downgrade and `prisma.config.ts` removal.
- Migration SQL written by hand (no live Postgres in this environment to run `prisma migrate dev`).
- The `for await`/claim concurrency test and integration tests were written to skip gracefully when no Postgres is reachable, so `npm test` stays green on a clone without Docker.
- All route handler `params` typing for Next.js 15 (`params` is a `Promise`).

## Time per phase (approx.)
- Setup (Prisma 5, vitest, seed, migration): 40 min
- State machine + tests: 25 min
- Auth + repositories: 40 min
- Order service (idempotency, tx, worker claim repo methods): 45 min
- Provider + worker (SKIP LOCKED, stale recovery, shutdown): 45 min
- API routes + error mapper + auth middleware: 50 min
- UI (login, dashboard, detail, admin): 50 min
- Tests (integration idempotency + concurrency): 30 min
- Docs + README + lint/tsc + commits: 40 min
Total: approx. 6.5 hours across focused sessions (CLAUDE.md caps the core build at 3–4 hours; docs/tests extended beyond).

## Verification
- `npx tsc --noEmit` passes.
- `npx eslint src` passes (no `any`, no unused vars in my code).
- `npm test` passes (8 tests; integration tests skip without Postgres).
- End-to-end against a real DB requires `docker compose up -d && npx prisma migrate dev && npx prisma db seed`, then `npm run dev` and `npm run worker`.

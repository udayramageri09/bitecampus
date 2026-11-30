# SESSION_HANDOFF

Claude updates this at the end of each long session. Keep only the latest state; history lives in Git and `docs/learning/LEARNING_LOG.md`.

**Date:** 2026-11-30
**Branch:** feat/m1-foundation   **Last commit:** 962028d feat(web): add Vite + React + Tailwind app shell (M1b not yet committed — see below)
**Current milestone:** M1b — complete, uncommitted. M2 next.

## Done this session
- M1 (npm workspaces, Express API skeleton, Vite/React web shell) — committed as 5 commits on `feat/m1-foundation`, not yet merged to `main` (no PR opened yet).
- M1b (Prisma 6.19.3 connection, DB-aware `/ready`) — built and verified, **not yet committed**. Commit plan + PR description already given to the owner.
- Decision recorded: `docs/OPEN_DECISIONS.md` P-032 — Prisma 6 chosen over 7 (7 requires a driver-adapter setup: `prisma.config.ts`, `@prisma/adapter-pg`; the `npm audit` ReDoS/stack-exhaustion finding in `@prisma/config`'s deps affects the `prisma` CLI on both majors, never `@prisma/client`, so it didn't drive the choice).
- Full repo audit done: nothing secret or build-artifact-like is tracked or about to be tracked; `.env`/`.env.test`/`node_modules` correctly git-ignored; no stray caret-range dependency versions.

## Verified commands (with result)
- `npm run typecheck` → clean, both workspaces
- `npm run lint` → clean
- `npm run test` → 3/3 passing (`/health`, `/ready` — genuinely hits the real `bitecampus_test` DB via Prisma, confirmed by its ~70ms response time vs 1-6ms for the others — and the 404 error envelope)

## Blockers / open questions
- `main` is still at the original `77eca26` doc-only commit — M1's PR hasn't been opened/merged yet, so M1b's commits are sitting on top of `feat/m1-foundation` rather than a separate `feat/m1b-prisma` branch. Owner to decide branch/PR split when ready.
- `npm audit`: 4 high-severity findings, all transitive through `prisma`'s own `@prisma/config` dependency (`effect`, `deepmerge-ts`) — CLI-only, never shipped in the running API. Accepted knowingly, not fixed (fixing means downgrading below 6.13, a bigger, unreviewed version jump).

## Next step
- Owner commits M1b (2-commit plan already given), pushes, merges M1 (+M1b) to `main`, creates `feat/m2-auth`.
- M2: Google sign-in (`AUTH_DEV_STUB` for now), sessions + CSRF, Role/Permission/UserRole/RolePermission tables, minimal `Student` table (moved up from M3 per owner's ordering fix), `AuditEvent` table (code-level INSERT/SELECT-only discipline now; the actual Postgres role-level GRANT restriction from `DATABASE_DESIGN.md` §5 waits until a separate app DB role exists — revoking from a table's owner role is a no-op in Postgres, so it would have zero real effect today).

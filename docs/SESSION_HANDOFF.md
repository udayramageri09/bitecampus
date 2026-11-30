# SESSION_HANDOFF

Claude updates this at the end of each long session. Keep only the latest state; history lives in Git and `docs/learning/LEARNING_LOG.md`.

**Date:** 2026-12-01
**Branch:** feat/m2-auth (branched clean from `main` at `e44d1d9`, which already has M1+M1b merged via PR #1/#2/#3)
**Current milestone:** M2 — schema + migration done and applied to both databases; application code (auth service, sessions, RBAC, routes, tests) **not started yet**. Nothing committed on this branch yet.

## Done this session
- `prisma/schema.prisma`: added `User`, `Student` (moved up from M3 per owner's ordering fix — sign-in needs the roster check), `Role`, `Permission`, `UserRole`, `RolePermission`, `Session`, `AuditEvent` + 3 enums. Every `DateTime` uses `@db.Timestamptz(3)` (DR-T1, explicit millisecond precision).
- Migration `20261130182901_m2_identity_and_audit` created with `--create-only`, reviewed line-by-line with the owner, then hand-edited to add: a `BEFORE UPDATE OR DELETE` trigger making `AuditEvent` append-only at the DB level (we connect as the `postgres` superuser today, which bypasses ordinary GRANT/REVOKE — see P-033), and `CHECK (email = lower(email))` on `User` and `Student`.
- Migration **applied to both** `bitecampus_dev` and `bitecampus_test` (the latter via `node --env-file=.env.test node_modules/prisma/build/index.js migrate deploy`, since `prisma migrate deploy` has no `--env-file` flag and I never read `.env.test`'s contents directly).
- Decisions recorded: `docs/OPEN_DECISIONS.md` P-032 (Prisma 6 over 7) and P-033 (AuditEvent append-only staged: trigger now, real least-privilege-role GRANT targeted at M10).
- Installed `google-auth-library@11.3.4` and `cookie@2.0.2` in `apps/api` (not yet used by any code).

## Verified commands (with result)
- `npm run test` → 3/3 passing against `bitecampus_test` post-migration (still just the M1b health/ready/404 tests — no M2 tests written yet)
- Migration apply output confirmed the correct target database by name each time (`bitecampus_dev`, then `bitecampus_test`)

## Blockers / open questions
- None blocking. `npm audit`: still the same 4 high-severity findings, all transitive through `prisma`'s own `@prisma/config` dependency — CLI-only, accepted (see P-032).

## Next step (continuing M2, same session when resumed)
- `GoogleTokenVerifier` interface + `RealGoogleVerifier` (google-auth-library) + `DevStubVerifier`, selected by `AUTH_DEV_STUB`; hard guard: refuse to boot if `AUTH_DEV_STUB=true` and `NODE_ENV=production`.
- Login service (domain check → roster check → upsert User/link Student/ensure STUDENT role → create Session, hashed token).
- CSRF via HMAC(SESSION_SECRET, sessionToken) with `crypto.timingSafeEqual` for comparison (owner's explicit requirement — not `===`).
- `requirePermission` middleware (401 no session, 403 wrong permission), routes (`POST /auth/google`, `POST /auth/logout`, `GET /me`, `GET /auth/csrf`).
- Seed script: full Role/Permission/RolePermission matrix from `USER_ROLES_AND_PERMISSIONS.md` §3 (9 roles, 25 permissions) + first-Main-Admin bootstrap CLI (P-017).
- Tests: AC-AUTH-01 as a unit test (mock google-auth-library's boundary); AC-AUTH-02..05 as integration tests against `bitecampus_test` using the dev stub; RBAC 401/403 tests against the `requirePermission` middleware directly.
- Then: `/explain-feature` walkthrough, 3 interview questions, Notion updates, COMMIT PLAN, PR description — all still owed for M2.

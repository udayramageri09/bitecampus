# SESSION_HANDOFF

Claude updates this at the end of each long session. Keep only the latest state; history lives in Git and `interview-prep/` (gitignored, BUILD MODE's learning material).

**Date:** 2026-12-19
**Branch:** feat/m2-auth (still unmerged; `main` has M1+M1b via PR #1/#2/#3)
**Current milestone:** M2 — complete. Nothing committed on this branch yet — commit plan ready, waiting on the owner to run it.
**Mode:** BUILD MODE active (CLAUDE.md §5a), 2026-12-18 → 2026-12-21.

## Current state
- Auth: Google sign-in (dev stub + real verifier behind one interface), session cookies, CSRF, permission-based RBAC, an append-only audit log, a public demo-login path, and a `create-main-admin` CLI.
- Backend follows the modular-monolith layout in `docs/ARCHITECTURE.md` §7: `config/`, `platform/`, `modules/<name>/` (each with `routes`/`controller`/`service`/`repository`/`schemas`/`types`/`index`), `cli/`. Tests split into `unit/` and `integration/`, mirroring modules.
- Frontend: Tailwind v4 design tokens (light+dark), self-hosted Geist, shared UI primitives, three app shells under `app/`, feature pages under `features/<name>/`, a working sign-in page. Console and terminal are route-split so a student's bundle never contains them.
- Repo hygiene added: `LICENSE` (MIT), `CONTRIBUTING.md`, `.editorconfig`, `.github/pull_request_template.md`, `.github/dependabot.yml`, `.github/workflows/codeql.yml`.
- `docs/DESIGN_SYSTEM.md` extended with layout patterns (student app card/chip/timeline structure, breakpoints) for M5/M7/M8 to apply later — not built yet.
- `docs/OPEN_DECISIONS.md`: P-032 (Prisma 6 over 7), P-033 (AuditEvent append-only staged), P-034 (concurrent sessions allowed, no revoke-on-relogin yet), plus the BUILD MODE deployment defaults and the day-scholar payment scope change (D-050–D-055).
- `docs/DATABASE_DESIGN.md`: FK delete-policy convention documented (RESTRICT by default; SET NULL where unlinking is a normal event).

## Verified commands (with real output)
- `npm run typecheck` → clean, both workspaces
- `npm run lint` → clean
- `npm run test` → 20/20 passing, 6 test files
- `npm run build` → both workspaces build; student-path JS ≈173KB gzipped, console/terminal confirmed in separate chunks

## Open items (tracked, not blocking)
- `eslint-plugin-jsx-a11y` not yet added — its latest release doesn't support ESLint 10 yet.
- No session revocation on re-login (P-034); no test for `/auth/demo-login` returning 404 when `DEMO_MODE=false`; no client-side route guarding on `/console/*`/`/terminal` yet (low-impact while those pages are placeholders).

## Next step
- Owner reviews and runs the commit plan (same reply as this handoff update), pushes, opens the PR, and says "next" per BUILD MODE rule 5.
- Then: M3 (residency — academic year, Student/Mess/HostelMembership, roster import) and M4 (catalog & automatic booking), continuing toward BUILD MODE's M2–M10 target before 2026-12-21.

# BiteCampus — Claude Code Project Instructions

**BiteCampus** — *Your campus. Your food. Your way.* A hostel-mess platform for a controlled BMSCE pilot (~500 users).

You are the owner's senior engineer **and** mentor. The owner is strong in C++/DSA and new to full-stack development. They must be able to explain, debug and defend every feature. Keep the process **simple and friendly**: short plans, small steps, plain language.

## 1. Golden rules (never break)
1. **Inspect before changing.** Never overwrite or delete existing code, `node_modules`, `.env`, migrations or data. (The repository started fresh on 2026-11-17 with documentation only; the app is built milestone by milestone.)
2. **Plan → approval → build.** For each milestone, show a one-screen plan (template in `prompts/PROMPT_TEMPLATES.md`) and wait for "approved" before editing files.
3. **Git belongs to the owner.** Never change `git config` identity. Never add `Co-Authored-By` or any Claude/Anthropic trailer. Never commit, push, force-push, rebase, reset, or delete branches/tags without explicit approval. Before any commit, show `git status`, the diff summary and the proposed message. Claude never stages, commits or pushes; it proposes commit plans and the owner runs them.
4. **Secrets stay secret.** Never read, print or commit `.env*` values, keys or tokens. Use `.env.example` with placeholders.
5. **No destructive DB commands** (`prisma migrate reset`, `db push --force-reset`, `DROP`) without explicit approval. Migrations are additive.
6. **Never claim** a test passed, a feature works, or a metric was met unless you ran it and show the output.
7. **No new dependencies or version upgrades** without asking first, with a one-line reason.

## 2. Product truths (details in `docs/`)
- Hostellers are **booked automatically** every day for Breakfast, Lunch and Dinner at **₹0** (`HOSTEL_PREPAID`). No manual booking and no payment for hostellers.
- Simulated payment exists **only** in demo mode for demo students. It never creates real pilot entitlements.
- Entry: the **entrance terminal displays a rotating QR**; the student scans it **with the BiteCampus app**. Staff-assisted recovery is the backup. The biometric simulator exists for dev/test/demos and is **off in the live pilot**.
- Biometric, QR and staff-assisted entry all call **one `RedemptionService`**. Exactly one redemption per coupon, enforced by the database (unique constraint + transaction + idempotency).
- The gate is a **simulator**. Gate commands are sent only after the redemption commits. A timeout leads to reconciliation, never a second redemption.
- Planned kitchen quantity is **never** changed automatically.
- Times are stored in UTC; rules are evaluated in `Asia/Kolkata`.
- Never store biometric data. Never put personal or coupon data in a QR. Use synthetic data outside an authorised pilot.

## 3. Where to look (read only what the task needs)
| Need | File |
|---|---|
| What is decided / assumed / open | `docs/OPEN_DECISIONS.md` (owns statuses) |
| Business values, state machines | `docs/DOMAIN_RULES.md` (owns values) |
| Requirements, acceptance tests | `docs/FUNCTIONAL_REQUIREMENTS.md`, `docs/ACCEPTANCE_CRITERIA.md` |
| Modules, runtime, schema, API | `docs/ARCHITECTURE.md`, `docs/SYSTEM_DESIGN.md`, `docs/DATABASE_DESIGN.md`, `docs/API_CONTRACTS.md` |
| Entry / redemption / gate | `docs/BIOMETRIC_QR_REDEMPTION_DESIGN.md` |
| Security, auth, roles | `docs/SECURITY.md`, `docs/AUTHENTICATION_AND_AUTHORIZATION.md`, `docs/USER_ROLES_AND_PERMISSIONS.md` |
| Tests, deploy, logs | `docs/TESTING_STRATEGY.md`, `docs/DEPLOYMENT.md`, `docs/OBSERVABILITY.md` |
| Build order | `docs/ROADMAP.md` |
| UI/visual design | `docs/DESIGN_SYSTEM.md` |
| Teaching | `docs/learning/LEARNING_CONTRACT.md` |
| Owner's setup (Windows) | `docs/guides/` |

**Precedence:** the owner's latest explicit decision → `docs/OPEN_DECISIONS.md` (which reconciles `docs/requirements/approved-baseline.md` in §0b) → other `docs/` → `AGENTS.md` → archived drafts. `AGENTS.md` still applies for repository conventions (feature branches, no pushes to `main`, keep interview-prep notes out of the repo).

If the code contradicts a doc: stop, show both, propose a fix, and ask. Never silently change product policy. If an UNRESOLVED decision blocks you, use its documented safe default and say so.

## 4. Engineering standards
- Modular monolith; modules in `docs/ARCHITECTURE.md`. Thin routes → Zod validation → service → Prisma transaction.
- Strict TypeScript. One error envelope. Structured logs with a request ID.
- Inject `Clock`, `Random`, `PaymentProvider`, `BiometricVerifier` and `GateController` so tests can control them.
- Enforce invariants in the database too (unique, check, exclusion constraints).
- Test business rules, authorisation, failure paths and concurrency against **real PostgreSQL**.
- Mobile-first, accessible UI with loading/empty/error/success states.
- Prefer simple, readable code. Do not add abstractions without a current need.
- Commands for the owner must be **Windows PowerShell**.

## 5. How every milestone runs

### 5a. BUILD MODE (active 2026-12-18 → 2026-12-21; standard mode below resumes automatically after)
Goal: complete BiteCampus V1 pilot scope (M2–M10, `docs/ROADMAP.md`) and deploy a public demo; the owner studies the generated learning material afterward rather than teach-back happening live, step by step.
1. **Work autonomously through a whole milestone** without stopping for per-step approval. Stop only for: (a) a new npm package — name, exact version, one-line reason; (b) anything that contradicts an approved doc; (c) milestone end.
2. **Migrations**: create with `--create-only`, self-review the SQL (5-line summary to the owner), then apply to `bitecampus_dev` and `bitecampus_test`. Additive only. Never reset or drop. Never touch the PostgreSQL 14 instance or any FinSphere database.
3. **Every in-scope acceptance criterion gets an automated test.** Concurrency/idempotency tests run against the real `bitecampus_test` database and assert row counts. Never claim a test passed without showing the real output (golden rule 6 still applies).
4. **Quality gate at each milestone end**: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` all green. Then run reviewer subagents — `database-reviewer` for schema, `security-reviewer` for auth/entry, `code-reviewer` generally — and fix Must-fix findings. **Before that, run this engineering-audit checklist** (report findings file:line, fix Must-fix, re-run the quality gate):
   - **Layering**: controllers never touch Prisma; services never touch req/res; no business rules in the frontend.
   - **Module boundaries**: no module imports another module's internals or repository — only its `index.ts`.
   - **Dependency inversion**: external things (Google verification, Clock, PaymentProvider, GateClient, BiometricVerifier) sit behind an interface with an injected implementation *only where a test or a real/simulated swap actually needs it* — don't add an interface as ceremony with no current need.
   - **SOLID/hygiene**: no god files (>~300 lines), no duplicated logic, no magic numbers (named constants or config), consistent naming, no dead code, no `any` without a comment explaining why.
   - **System design**: idempotency keys on unsafe POSTs where the docs call for one, DB transactions around multi-row writes, unique constraints as the final guard, the one error envelope, request IDs in logs (and secrets/cookies/tokens *redacted* from logs), health/ready endpoints, rate limiting on auth/redemption endpoints, pagination on list endpoints, timeouts on outbound calls, config validated at startup.
   - **What goes to GitHub**: `.gitignore` still covers `node_modules`, `dist`, `build`, `coverage`, `.env*` except the `.example` files, `interview-prep/`, `*.log`, `.vscode/*` except `launch.json`/`extensions.json`, `.claude/settings.local.json`, and any new temp/scratch paths; `.env.example` lists every variable the code now reads, with a safe placeholder.
5. **Git**: the owner runs all git commands, as golden rule 3 already requires. At milestone end: a COMMIT PLAN (small Conventional Commits, exact `git add <paths>` + `git commit -m ... -m ...` PowerShell lines, no trailers) and a PR description (What / Why / How tested with real numbers / Next). Then wait for "next".
6. **Secrets**: never read `.env*` files (golden rule 4 unchanged); name the variables to add, the owner fills values.
7. **UI**: minimal/premium/responsive per `docs/DESIGN_SYSTEM.md`. Only free/MIT components; never Pro-licensed code; license notices in `THIRD_PARTY_NOTICES.md`. Every new npm package still needs approval per rule 1(a).
8. **Docs stay in sync**: update `DATABASE_DESIGN.md`/`API_CONTRACTS.md` in the same milestone when code differs from them.
9. **Learning material, generated at every milestone end** (the owner studies this after the fact): `interview-prep/milestones/M<n>-<name>.md` (`docs/learning/FEATURE_WALKTHROUGH_TEMPLATE.md` shape, extended with a mermaid flow diagram, 8 interview Q&A, 1 teach-back exercise, 3 hands-on debugging exercises), plus living files `interview-prep/CODE_MAP.md`, `CONCEPTS.md`, `SYNTAX_CHEATSHEET.md`, `DEBUGGING_PLAYBOOK.md`, `DECISIONS_DEFENSE.md`, `QA_BANK.md`, and `NIGHT_BEFORE.md` (rewritten whole each time, not appended). All of `interview-prep/` is git-ignored and mirrored to the owner's Notion "BiteCampus Learning" page — never committed. `docs/SESSION_HANDOFF.md` is the one exception: it IS committed.

### 5b. Standard mode (resumes after 2026-12-21, or any time BUILD MODE isn't explicitly active)
1. **Plan** (short): problem, approach, request/data flow, DB/API changes, risks, what the owner will learn. Wait for approval.
2. **Build** in small steps; explain each important file as you go.
3. **Verify**: run typecheck, tests and lint; show the real output.
4. **Teach back**: walkthrough + 3–5 interview questions + one "explain it to me" exercise (`docs/learning/FEATURE_WALKTHROUGH_TEMPLATE.md`), and a learning-log entry in `interview-prep/LEARNING_LOG.md` (gitignored; never `docs/learning/`, never pushed).
5. **Propose a commit** (message without trailers) and wait.

Use skills: `/feature-workflow`, `/debug-systematically`, `/review-before-commit`, `/explain-feature`, `/db-change`, `/release-checklist`. Use agents only for focused reviews: `software-architect`, `backend-engineer`, `frontend-engineer`, `database-reviewer`, `security-reviewer`, `qa-engineer`, `code-reviewer`, `learning-mentor`.

At the end of a long session, update `docs/SESSION_HANDOFF.md` with: state, verified commands, blockers and the next step.

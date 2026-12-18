# ARCHITECTURE

> **Subject to the read-only repository audit.** The existing application may already have a structure. Adapt this document to sound existing code rather than forcing a rewrite (D-004).

## 1. Style
**Modular monolith** (D-003): one Express API process, one React SPA, one PostgreSQL database. Code is organised by business module. Modules talk to each other through exported service interfaces, never through each other's tables.

Why not microservices: about 500 users, one team of one, and strong cross-entity transactions (booking + coupon, challenge + coupon + redemption) that are trivial in one database and hard across services. No Redis or queues: PostgreSQL row locks, unique constraints and a small job table cover idempotency, rotation and reconciliation at this scale (NFR-20).

## 2. Context diagram
```text
 Student phone (BiteCampus SPA)        Staff browser (SPA, staff routes)
          │  HTTPS + session cookie            │
          ▼                                    ▼
 ┌─────────────────────────── BiteCampus API (Express) ───────────────────────────┐
 │ identity · catalog · booking · payments(sim) · coupons · entry · redemption ·   │
 │ gate · operations · feedback · audit · platform                                 │
 └───────────┬──────────────────────────┬──────────────────────────┬───────────────┘
             │ Prisma                   │ HMAC-signed HTTPS        │ in-process adapter
             ▼                          ▲                          ▼
        PostgreSQL           Entrance terminal (kiosk SPA)   Gate-controller simulator
                             · biometric simulator            (V2: real controller adapter)
                             · rotating QR display
        Google Identity (token verification keys)
```

## 3. Modules
| Module | Owns (tables) | Exposes | Pilot |
|---|---|---|---|
| `identity` | User, Role, Permission, UserRole, Session | `verifyGoogleSignIn`, `getPrincipal`, `requirePermission` | ✔ |
| `residency` | Student, Mess, HostelMembership, RosterImportBatch | `isEligibleForMeal(student, mealService)` (DR-AB13), roster import, membership changes | ✔ |
| `catalog` | MealSlotConfig, MealService, MenuItem | `ensureMealServices(horizon)`, `getCurrentService(checkpoint, now)` | ✔ |
| `booking` | Booking | `AutoBookingGenerator.run(horizon)`, `ensureAutoBooking(student, service)` (safety net), `optOut`, `createDemoBooking` | ✔ |
| `payments` | PaymentAttempt | `PaymentProvider` (Simulated) | demo only |
| `coupons` | MealCoupon | `issueCoupon`, `findRedeemable` | ✔ |
| `entry` | Checkpoint, EntranceTerminal, QrChallenge, BiometricEvent, EntryAttempt | `issueChallenge`, `verifyQr`, `verifyBiometricEvent`, `BiometricVerifier` (Simulated) | ✔ |
| `redemption` | Redemption | `RedemptionService.redeem` — the only writer of `REDEEMED` | ✔ |
| `gate` | GateCommand | `GateController` (Simulated), `reconcile` | ✔ |
| `operations` | PlannedQuantityAdjustment | dashboards, planned quantity | ✔ |
| `feedback` | Feedback | create/list | ✔ |
| `audit` | AuditEvent | `audit.record(tx, event)` | ✔ |
| `platform` | IdempotencyRecord, JobRun | config, errors, logging, clock, idempotency middleware | ✔ |
| `kitchen-inventory` | — | — | V1.1 (F-001/F-002) |
| `events-guests` | — | — | V1.1 (F-003–F-005) |
| `notifications`, `reporting` | — | — | V1.1 (F-007/F-008) |

Dependency direction: `booking → residency, catalog, coupons`; `entry → redemption → booking (safety net), coupons, catalog, residency`; `redemption → audit`; `gate` is called by the entry application service after commit; nothing depends on `gate` inside a transaction.

## 4. Backend request flow
`route → auth (session or terminal HMAC) → requirePermission → Zod validation → idempotency middleware (where applicable) → application service → Prisma transaction → response mapper → error handler`

- Routes are thin; services hold rules; Prisma calls stay inside module repositories or services.
- One error class hierarchy (`DomainError` with a code) mapped to the envelope in `API_CONTRACTS.md`.
- Services take injected `Clock`, `Random`, `PaymentProvider`, `BiometricVerifier` and `GateController` (NFR-13, NFR-18).
- **Rate limiting layers, never fights.** `platform/rate-limit.ts`'s `generalRateLimit` is mounted once, globally, after `/health`/`/ready` and before every other route (present and future) — generous (`RATE_LIMIT_MAX`/`RATE_LIMIT_WINDOW_MS`, config-driven), so no route is ever unrate-limited by omission. A route with its own tighter need (today: `authRateLimit` on the login routes; later: terminal QR refresh every ~15s, redemption at meal-rush volume) adds its own `express-rate-limit` instance as additional route-specific middleware — each limiter tracks an independent counter, so the general one and a route-specific one never conflict, whichever is hit first just responds `429` first.

## 5. Integration boundaries (replaceable)
```ts
interface PaymentProvider   { createAttempt(...); reportOutcome(...); }            // Simulated in V1
interface BiometricVerifier { verify(terminalId, sample?): Promise<BiometricResult> } // Simulated; never receives biometric data in V1
interface GateController    { open(cmd: GateCommandRef): Promise<GateOutcome>;
                              status(commandId): Promise<GateOutcome> }               // Simulated in V1
```
Real V2 adapters implement the same interfaces behind configuration (F-009–F-011).

## 6. Frontend
- One React SPA with three route areas: `/app` (student), `/staff` (permission-gated) and `/terminal` (kiosk, device-authenticated). They could be split later if needed.
- Feature folders: `auth`, `meals`, `bookings`, `coupons`, `entry` (scanner), `history`, `feedback`, `staff/*`, `terminal`.
- A typed API client in one place; server state via a query library (TBD by audit); no business rules in the UI (DR-R1).
- QR scanning uses a maintained browser library over `getUserMedia` (chosen in implementation; requires HTTPS).

## 7. Repository layout (as built, M2 onward)
```text
apps/api/src/
  config/            env loading + validation only
  platform/          db, logger, errors, request context, http middleware (cross-cutting, no business rules)
  modules/<name>/    one folder per domain module, each with:
                        <name>.routes.ts      HTTP wiring only
                        <name>.controller.ts  parse/validate request → call service → shape response
                        <name>.service.ts     business rules (no Express, no req/res)
                        <name>.repository.ts  Prisma access only
                        <name>.schemas.ts     Zod request/response schemas
                        <name>.types.ts       domain types and interfaces
                        index.ts              the module's public API; other modules import ONLY from here
  jobs/              schedulers and job entry points (introduced in M4 — automatic booking; none exist yet)
  cli/               admin CLI commands
  app.ts, server.ts
apps/api/tests/      unit/ (services with fakes) and integration/ (HTTP + real test DB), mirroring modules
apps/web/src/
  app/               router, providers, the three shells (student, console, terminal)
  features/<name>/   pages + components + hooks + api calls for one feature
  components/ui/     shared design-system components
  lib/               api client, formatting, utils
  styles/            tokens and global CSS
prisma/, docs/, .github/ at the root.
```

**Deviations from the template above, and why:**
- `modules/identity/` has an `identity.middleware.ts` beyond the six listed files. `requireSession`/`requirePermission`/`requireCsrf` are Express middleware (they touch `req`/`res`), so they can't live in `identity.service.ts` (services never touch req/res) — but they're also not "a controller for one route," they're reusable guards other modules will import via `identity`'s `index.ts` once more modules exist (`ARCHITECTURE.md` §3 already lists `requirePermission` as something `identity` exposes). A seventh file name for this recurring shape (auth-guard middleware) is more honest than forcing it into `service.ts` or `controller.ts`.
- `modules/identity/` also has several small supporting files that aren't one of the six core types: `verifier.ts`/`real-google-verifier.ts`/`dev-stub-verifier.ts` (the injected `GoogleTokenVerifier` and its two implementations), `session.ts` (token generation/hashing, cookie serialize/parse), `csrf.ts` (HMAC token logic), `rate-limit.ts` (the per-route limiter), `demo-accounts.ts` (the one shared list of synthetic demo accounts). These are kept as separate single-responsibility files rather than folded into `identity.service.ts`, which would otherwise have to own crypto, cookie parsing, and third-party library wiring as well as business rules. They're internal to the module — only `identity.controller.ts`/`identity.service.ts`/`identity.routes.ts`/`identity.middleware.ts` import them directly.
- `modules/audit/` has only `audit.service.ts`, `audit.types.ts`, and `index.ts` — no routes/controller/repository/schemas. Nothing calls audit over HTTP yet (it's written to from inside other modules' transactions), so those files would be empty ceremony until a real audit-viewer endpoint exists (M8).
- `apps/web/src/features/` is grouped by **product area** for now (`auth/`, `student/`, `console/`, `terminal/`), not yet one folder per fine-grained feature (e.g. `booking/`, `coupons/`, `history/` as separate folders). Every page in `student/`/`console/` is still an empty-state placeholder with no feature-specific logic, hooks, or API calls of its own — splitting them further now would be folders with nothing feature-specific in them. Re-split as real logic lands per page (M5 for `student/`, M7/M8 for `console/`).

## 7a. Module dependency diagram
```mermaid
graph TD
    Browser[Student/Staff browser] -->|HTTPS + session cookie| API[Express API]
    Terminal[Entrance terminal] -->|HMAC-signed HTTPS| API
    API --> identity[identity module]
    API --> audit[audit module]
    identity -->|audit.record in same tx| audit
    identity --> DB[(PostgreSQL via Prisma)]
    audit --> DB
    identity -.->|verifies| Google[Google Identity]
    future[residency · catalog · booking ·<br/>coupons · entry · redemption · gate<br/>— M3 onward] -.-> identity
    future -.-> audit
```
`identity` and `audit` are the only modules that exist as of M2. Every future module calling `identity` (for `requirePermission`) or `audit` (for `record`) does so through each module's `index.ts`, never through `identity.repository.ts`/`audit.service.ts` directly — see §3's dependency-direction rule, which this enforces at the file-boundary level now, not just by convention.

## 8. Background work
No queue. A minimal in-process scheduler (or a cron-triggered endpoint, Q-17) runs idempotent jobs, each recorded in `JobRun`:
- **Automatic booking** — hourly, on server start, and by manual trigger, over the whole horizon (P-026). It is safe to run any number of times (D-035).
- Expire coupons (P-018); expire challenges; query `UNKNOWN` gate commands.

Jobs are plain service functions, so integration tests call them directly with a fixed `Clock`.

## 9. Deferred-module seams
- `events-guests` will add `GuestCoupon` (or a `holderType` on `MealCoupon`) and call `RedemptionService` with guest identity (FR-EVT-04).
- `kitchen-inventory` reads `operations` counts; it never writes `plannedQuantity` automatically (D-024).
- Paid user categories (F-013) would add a booking source that uses `PaymentProvider`; automatic hosteller booking is unaffected.

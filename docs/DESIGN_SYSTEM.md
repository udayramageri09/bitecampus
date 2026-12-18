# DESIGN_SYSTEM

Recorded 2026-12-18 (BUILD MODE kickoff, owner's message). Governs all UI work from M2 onward. Brand colours (orange/white/deep charcoal, D-049) are compatible with and refined by the tokens below — this document owns the exact values.

## 1. Feel
Quiet and confident, in the style of Linear, Vercel and Apple Wallet. Lots of white space, one accent colour, crisp type, soft depth, small purposeful motion. No decorative gradients; no decoration that doesn't carry information.

## 2. Three surfaces
| Surface | Users | Layout |
|---|---|---|
| **Student app** | Hostellers, day scholars | Phone, design at 375px first. Bottom tab bar (Today · Coupons · History · Profile). One big "next meal" coupon card, like a wallet pass. Scan button always in thumb reach. Sheets, not modals. |
| **Staff/admin console** | Meal Admin, Main Admin, Counter Staff | Desktop 1280px+, usable on tablet. Collapsible sidebar, top bar with date + slot switcher, KPI tiles, charts, dense filterable tables. |
| **Entrance terminal** | Device, unattended | Landscape tablet/monitor. Full-screen dark theme, huge rotating QR, countdown ring, very large green/red result states readable from 2m. |

## 3. Tokens (Tailwind 4 `@theme`, light + dark)
- **Neutrals:** zinc scale. Background `#fafafa`, cards white, hairline borders zinc-200. Dark mode: zinc-950 background.
- **Accent:** brand orange `#f97316` — **only** for the primary action and active state. Never used for status.
- **Status colours:** emerald (redeemed/paid), amber (pending), rose (failed/voided) — always paired with an icon + text label, never colour alone (accessibility).
- **Type:** Geist Sans (variable, self-hosted). Tabular numerals for all numbers. Scale: 12/14/16/20/24/32/48. KPI numbers large and light weight.
- **Shape:** 12px radius on cards, 10px on inputs, pill-shaped chips. Soft shadows (1–2 layers max); prefer borders over heavy shadows.
- **Spacing:** 4px grid. Mobile page padding 16px. Console max-width 1440px.
- **Icons:** Lucide only.

## 4. Motion
150–250ms, ease-out on enter; spring only for the coupon card and sheets. Used for: page transitions, KPI number counters, the success tick on redemption, skeleton loaders. **All motion off under `prefers-reduced-motion`.**

## 5. Component sources (free/MIT only)
| Source | License | Used for |
|---|---|---|
| shadcn/ui | MIT | Foundation for all three surfaces |
| beui.dev | MIT (Motion + Tailwind, shadcn CLI) | Buttons, toasts, tabs, coupon card motion |
| boardui.com Starter | MIT (React 19, Tailwind 4, React Aria, TanStack Table, Recharts) | Console layout, KPI tiles, tables |
| evilcharts.com | Recharts + shadcn — **check the repo license before copying** | Staff charts |
| liquidglass.onemorethink.dev | MIT (WebGL2) | At most one place (landing hero or terminal frame); **never** in the student app |
| transitions.dev, uiarc.dev, kobra.systems, bencho.dev | Visual reference only | Re-implement rather than copy unless the license is clearly permissive |
| horizonx.so | — | Not used |

## 6. Rules
1. **Never** Pro or paid code, from any source above or elsewhere. Every license noted in `THIRD_PARTY_NOTICES.md`.
2. Components live in `apps/web/src/components/`. Every new npm package still needs the owner's approval (CLAUDE.md golden rule 7 / BUILD MODE rule 1a), regardless of how small.
3. **Mobile budget:** student app first load ≤200KB JS gzipped. Charts and the console are lazy-loaded, never in the student bundle. Lighthouse mobile ≥90 for Performance and Accessibility on the student dashboard.
4. **Accessibility:** WCAG AA contrast, 44px touch targets, visible focus rings, keyboard-navigable console, screen-reader labels on QR/scan states.
5. Every screen has **loading** (skeleton), **empty**, **error**, and **success** states — no exceptions.

## 7. Staff dashboard charts (built in M7/M8, not before)
- Planned vs booked vs redeemed, by slot, today — grouped bar
- Live entries per 10 minutes in the current slot — area
- Opt-out and no-show rate, last 14 days — line
- Feedback rating distribution per meal — bar
- Paid meals sold today + test revenue — KPI tile, explicitly labelled "Test mode"
- Reconciliation queue count — KPI tile

## 8. M2 foundation (build once, reuse everywhere)
Set up in M2, before any feature screen: shadcn/ui on the existing Vite + Tailwind 4 stack, design tokens (light + dark) per §3, Geist font self-hosted, the three app shells (student bottom tabs, console sidebar, terminal full-screen) as empty layouts, and one polished sign-in page exercising the whole token set.

## 9. Layout patterns (recorded 2026-12-19; apply when building M5 and M7/M8 — not built yet)
Inspired by Swiggy's information architecture — **structure and responsive behaviour only**. Never copy Swiggy's logo, illustrations, copy, icons, or exact colours; stay minimal zinc + the single orange accent so BiteCampus never reads as a clone.

### Student app
- Sticky top bar: mess name, today's date, avatar. Search only on History.
- Horizontally scrollable meal-slot chips (Breakfast · Lunch · Dinner) with status badges (Booked / Redeemed / Opted out / Closed) — icon + text, never colour alone (§6.4). Scroll on mobile, wrap on desktop.
- Meal cards: meal name, time window, menu preview, status, primary action. Grid on desktop, full-width stack on mobile.
- Today's menu: collapsible sections per meal with veg / non-veg / egg markers (icon + label, not colour only).
- Day scholars: a "Buy · ₹\<price\>" action on each purchasable meal card (D-055 — Razorpay test mode, M9).
- Sticky bottom action bar, above the tab bar: "Lunch open now · Scan to enter" for hostellers; "Pay ₹\<price\>" during checkout. Hidden entirely when there's no action.
- Coupon status timeline: Booked → Entry scanned → Redeemed (or Gate timeout → Reconciled).
- Filter chips on History: This week · Redeemed · Missed · Paid.
- Skeleton cards for every loading state (§6.5 — no exceptions).

### Breakpoints
| Width | Layout |
|---|---|
| < 640px | Single column, bottom tab bar, sticky action bar, 44px touch targets |
| 640–1024px | Two-column card grid; bottom tabs become a slim side rail |
| > 1024px | Student views centred, max-width ~960px; staff console full sidebar layout, max-width 1440px |

### Staff console
Reuse the student app's chip filters and card patterns for tables and KPI tiles; filters stay sticky above tables.

### Process
Test every UI milestone at 375px, 768px, and 1440px, and describe each breakpoint's behaviour in that milestone's learning-pack entry (`interview-prep/milestones/M<n>-*.md`). If the existing shells (`apps/web/src/app/{Student,Console,Terminal}Shell.tsx`) conflict with a pattern here once real content lands, list the conflict in that milestone's engineering-audit findings rather than silently diverging.

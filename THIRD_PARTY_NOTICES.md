# THIRD_PARTY_NOTICES

Free/permissive-licensed packages added since M2. All are free for this use; none are "Pro" or paid. Licenses were read directly from each package's own `package.json`, not assumed.

## UI (`docs/DESIGN_SYSTEM.md`)
| Package | License | Used for |
|---|---|---|
| [geist](https://www.npmjs.com/package/geist) | OFL-1.1 (SIL Open Font License) | Self-hosted Geist Sans font |
| [clsx](https://www.npmjs.com/package/clsx) | MIT | Conditional className composition (`cn()` helper) |
| [tailwind-merge](https://www.npmjs.com/package/tailwind-merge) | MIT | Resolves conflicting Tailwind classes (`cn()` helper) |
| [class-variance-authority](https://www.npmjs.com/package/class-variance-authority) | Apache-2.0 | Variant-based component styling (Button, etc.) |
| [lucide-react](https://www.npmjs.com/package/lucide-react) | ISC | Icon set (`DESIGN_SYSTEM.md` §3: "Icons: Lucide only") |
| [@radix-ui/react-slot](https://www.npmjs.com/package/@radix-ui/react-slot) | MIT | `asChild` composition primitive used by Button |
| [motion](https://www.npmjs.com/package/motion) | MIT | Page/card entrance motion (successor to Framer Motion) |
| [react-router](https://www.npmjs.com/package/react-router) | MIT | Client-side routing across the three app shells |

## API / tooling
| Package | License | Used for |
|---|---|---|
| [express-rate-limit](https://www.npmjs.com/package/express-rate-limit) | MIT | Per-IP throttling on `/auth/google` and `/auth/demo-login` |
| [eslint-plugin-react-hooks](https://www.npmjs.com/package/eslint-plugin-react-hooks) | MIT | Lints hooks usage in `apps/web` |

No code was copied from beui.dev, boardui.com, evilcharts.com, or liquidglass.onemorethink.dev in M2 — the foundation (tokens, shells, sign-in page) was built directly against the packages above in their style. This file will be extended if/when source is adapted from those sites in a later milestone, per `docs/DESIGN_SYSTEM.md` §5-6.

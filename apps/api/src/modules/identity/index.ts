/** identity's public API (ARCHITECTURE.md §3: verifyGoogleSignIn/getPrincipal/
 * requirePermission) — other modules import ONLY from here, never reaching into
 * identity.service.ts, identity.repository.ts, etc. directly. */
export { identityRouter } from "./identity.routes.js";
export { requireSession, requirePermission, requireCsrf, requireJsonContentType } from "./identity.middleware.js";
export { getPrincipalFromToken, getUserSnapshot } from "./identity.service.js";
export type { Principal, UserSnapshot } from "./identity.service.js";

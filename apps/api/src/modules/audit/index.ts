/** audit's public API — other modules import ONLY from here, never from
 * audit.service.ts/audit.types.ts directly. */
export { record } from "./audit.service.js";
export type { AuditEventInput } from "./audit.types.js";

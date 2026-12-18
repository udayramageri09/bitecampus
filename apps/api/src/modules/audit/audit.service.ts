import type { Prisma } from "@prisma/client";
import { prisma } from "../../platform/db.js";
import type { AuditEventInput } from "./audit.types.js";

/** The only write path to AuditEvent anywhere in the codebase (DR-A1): insert only,
 * never update or delete. The database backs this up with a trigger (P-033) since a
 * least-privilege app role doesn't exist yet. Accepts an optional transaction client
 * so a caller can record the event in the same transaction as the business change. */
export function record(event: AuditEventInput, tx: Prisma.TransactionClient | typeof prisma = prisma) {
  return tx.auditEvent.create({
    data: {
      actorType: event.actorType,
      actorId: event.actorId ?? null,
      action: event.action,
      entityType: event.entityType,
      entityId: event.entityId ?? null,
      data: event.data,
      requestId: event.requestId ?? null,
    },
  });
}

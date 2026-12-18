import type { Prisma } from "@prisma/client";

export interface AuditEventInput {
  actorType: "USER" | "TERMINAL" | "SYSTEM";
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  data?: Prisma.InputJsonValue;
  requestId?: string | null;
}

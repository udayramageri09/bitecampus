import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../src/platform/db.js";
import * as audit from "../../../src/modules/audit/index.js";

describe("AuditEvent append-only trigger (P-033)", () => {
  it("rejects UPDATE at the database level", async () => {
    const event = await audit.record({
      actorType: "SYSTEM",
      action: "test.audit_trigger",
      entityType: "Test",
      entityId: randomUUID(),
    });

    await expect(prisma.auditEvent.update({ where: { id: event.id }, data: { action: "tampered" } })).rejects.toThrow();
  });

  it("rejects DELETE at the database level", async () => {
    const event = await audit.record({
      actorType: "SYSTEM",
      action: "test.audit_trigger",
      entityType: "Test",
      entityId: randomUUID(),
    });

    await expect(prisma.auditEvent.delete({ where: { id: event.id } })).rejects.toThrow();
  });
});

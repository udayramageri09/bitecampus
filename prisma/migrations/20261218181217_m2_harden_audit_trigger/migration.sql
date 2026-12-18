-- AddForeignKey
-- UserRole.grantedBy had no FK (unlike every other relation in this schema) — add
-- one now, before any role-assignment feature (role.assign.staff/privileged) starts
-- writing to it. SET NULL on delete: losing track of WHO granted a role shouldn't
-- block deleting that granter's own account.
ALTER TABLE "UserRole" ADD CONSTRAINT "UserRole_grantedBy_fkey" FOREIGN KEY ("grantedBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Harden the append-only trigger (P-033 follow-up): pin search_path so a future
-- version of this function that DOES resolve unqualified objects can't be tricked by
-- a session-level search_path change. No behavior change today — the function body
-- only raises an exception and resolves nothing unqualified.
CREATE OR REPLACE FUNCTION audit_event_append_only() RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  RAISE EXCEPTION 'AuditEvent is append-only: % is not allowed', TG_OP;
END;
$$;

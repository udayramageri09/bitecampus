import { ScrollText } from "lucide-react";
import { EmptyState } from "../../components/ui/empty-state";

export function AuditPage() {
  return (
    <EmptyState icon={ScrollText} title="No audit events shown yet" description="The audit viewer UI arrives in M8." />
  );
}

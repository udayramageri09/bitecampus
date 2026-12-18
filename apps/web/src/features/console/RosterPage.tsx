import { Users } from "lucide-react";
import { EmptyState } from "../../components/ui/empty-state";

export function RosterPage() {
  return <EmptyState icon={Users} title="No roster yet" description="Student and membership import arrives in M3." />;
}

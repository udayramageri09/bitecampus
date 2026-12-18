import { History } from "lucide-react";
import { EmptyState } from "../../components/ui/empty-state";

export function HistoryPage() {
  return <EmptyState icon={History} title="No history yet" description="Past meals and redemptions will appear here." />;
}

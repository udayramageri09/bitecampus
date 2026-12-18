import { LayoutDashboard } from "lucide-react";
import { EmptyState } from "../../components/ui/empty-state";

export function DashboardPage() {
  return (
    <EmptyState
      icon={LayoutDashboard}
      title="No data yet"
      description="KPI tiles and charts arrive in M7/M8 once booking and redemption data exists."
    />
  );
}

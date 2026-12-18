import { Ticket } from "lucide-react";
import { EmptyState } from "../../components/ui/empty-state";

export function CouponsPage() {
  return <EmptyState icon={Ticket} title="No coupons yet" description="Your issued meal coupons will appear here." />;
}

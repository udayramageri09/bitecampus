import { UtensilsCrossed } from "lucide-react";
import { EmptyState } from "../../components/ui/empty-state";

export function TodayPage() {
  return (
    <EmptyState
      icon={UtensilsCrossed}
      title="No meal yet"
      description="Your next meal coupon will show up here once booking is live (M4/M5)."
    />
  );
}

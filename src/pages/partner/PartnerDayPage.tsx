import { CalendarCheck2 } from "lucide-react";
import { PlaceholderPageCard } from "@/components/common/PlaceholderPageCard";

export function PartnerDayPage() {
  return (
    <PlaceholderPageCard
      title="My Day"
      description="Daily workspace for Talent Partners to review scheduled follow-ups, assigned priorities, and pending candidate outreach."
      routeLabel="/partner/day"
      roleLabel="Talent Partner"
      icon={CalendarCheck2}
    />
  );
}

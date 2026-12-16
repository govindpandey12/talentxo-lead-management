import { Briefcase } from "lucide-react";
import { PlaceholderPageCard } from "@/components/common/PlaceholderPageCard";

export function PartnerJobsPage() {
  return (
    <PlaceholderPageCard
      title="Jobs"
      description="View active client requisitions, hiring mandates, and role requirements owned by Talent Partners."
      routeLabel="/partner/jobs"
      roleLabel="Talent Partner"
      icon={Briefcase}
    />
  );
}

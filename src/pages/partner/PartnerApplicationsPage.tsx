import { ClipboardList } from "lucide-react";
import { PlaceholderPageCard } from "@/components/common/PlaceholderPageCard";

export function PartnerApplicationsPage() {
  return (
    <PlaceholderPageCard
      title="Applications"
      description="Review candidate submissions, interview progression, and stage updates linked to active jobs."
      routeLabel="/partner/applications"
      roleLabel="Talent Partner"
      icon={ClipboardList}
    />
  );
}

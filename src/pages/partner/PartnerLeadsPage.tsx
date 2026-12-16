import { ArrowRight, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { PlaceholderPageCard } from "@/components/common/PlaceholderPageCard";
import { Button } from "@/components/ui/button";

export function PartnerLeadsPage() {
  return (
    <PlaceholderPageCard
      title="Leads"
      description="Track client leads, discovery conversations, and partner ownership across the recruitment pipeline."
      routeLabel="/partner/leads"
      roleLabel="Talent Partner"
      icon={Users}
    >
      <div>
        <Button asChild variant="outline" size="sm">
          <Link to="/partner/leads/demo-lead-1">
            <span>Open Lead Detail Route</span>
            <ArrowRight className="size-4" />
          </Link>
        </Button>
      </div>
    </PlaceholderPageCard>
  );
}

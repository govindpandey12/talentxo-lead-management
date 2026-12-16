import { ArrowLeft, UserSearch } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { PlaceholderPageCard } from "@/components/common/PlaceholderPageCard";
import { Button } from "@/components/ui/button";

export function PartnerLeadDetailPage() {
  const { leadId } = useParams<{ leadId: string }>();

  return (
    <PlaceholderPageCard
      title={`Lead Detail${leadId ? `: ${leadId}` : ""}`}
      description="Detailed view for an individual recruitment lead, contact context, ownership state, and activity timeline."
      routeLabel={`/partner/leads/${leadId ?? ":leadId"}`}
      roleLabel="Talent Partner"
      icon={UserSearch}
    >
      <div>
        <Button asChild variant="outline" size="sm">
          <Link to="/partner/leads">
            <ArrowLeft className="size-4" />
            <span>Back to Leads</span>
          </Link>
        </Button>
      </div>
    </PlaceholderPageCard>
  );
}

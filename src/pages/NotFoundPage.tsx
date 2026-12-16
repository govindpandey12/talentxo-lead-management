import { Compass } from "lucide-react";
import { Link } from "react-router-dom";
import { PlaceholderPageCard } from "@/components/common/PlaceholderPageCard";
import { Button } from "@/components/ui/button";
import { getDefaultRouteForRole } from "@/services/roleService";
import { useAppStore } from "@/store/useAppStore";

export function NotFoundPage() {
  const activeRole = useAppStore((state) => state.activeRole);
  const homeRoute = getDefaultRouteForRole(activeRole);

  return (
    <PlaceholderPageCard
      title="Page Not Found"
      description="The requested route does not exist in this prototype."
      routeLabel="*"
      roleLabel="Navigation"
      icon={Compass}
    >
      <div>
        <Button asChild size="sm">
          <Link to={homeRoute}>Return to Workspace</Link>
        </Button>
      </div>
    </PlaceholderPageCard>
  );
}

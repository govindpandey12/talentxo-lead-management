import { Compass } from "lucide-react";
import { Link } from "react-router-dom";
import { BrandLogo } from "@/components/common/BrandLogo";
import { PlaceholderPageCard } from "@/components/common/PlaceholderPageCard";
import { Button } from "@/components/ui/button";
import { getDefaultRouteForRole } from "@/services/roleService";
import { useAuthStore } from "@/store/useAuthStore";

export function NotFoundPage() {
  const session = useAuthStore((state) => state.session);
  const destination = session ? getDefaultRouteForRole(session.role) : "/login";
  const ctaLabel = session ? "Return to Workspace" : "Go to Sign In";

  const card = (
    <PlaceholderPageCard
      title="Page Not Found"
      description="The requested route does not exist in this prototype."
      routeLabel="*"
      roleLabel={session ? "Navigation" : "TalentXO"}
      icon={Compass}
    >
      <div>
        <Button asChild size="sm">
          <Link to={destination}>{ctaLabel}</Link>
        </Button>
      </div>
    </PlaceholderPageCard>
  );

  // When unauthenticated, render without AppShell/Sidebar so zero protected nav is exposed.
  if (!session) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
        <div className="mb-6">
          <BrandLogo showSubtitle />
        </div>
        <div className="w-full max-w-2xl">{card}</div>
      </div>
    );
  }

  return card;
}

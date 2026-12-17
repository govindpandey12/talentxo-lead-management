import { ShieldAlert } from "lucide-react";
import { Link, Navigate, Outlet } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getDefaultRouteForRole } from "@/services/roleService";
import { useAppStore } from "@/store/useAppStore";
import { useAuthStore } from "@/store/useAuthStore";
import type { UserRole } from "@/types";

interface PartnerRouteGuardProps {
  roleOverride?: UserRole;
  authOverride?: boolean;
}

/**
 * Route-level guard for `/partner/*` routes.
 * 1. Redirects unauthenticated visitors to `/login`.
 * 2. Prevents Operations users from viewing Partner routes alongside Operations chrome.
 */
export function PartnerRouteGuard({
  roleOverride,
  authOverride,
}: PartnerRouteGuardProps = {}) {
  const session = useAuthStore((state) => state.session);
  const storeRole = useAppStore((state) => state.activeRole);

  const isAuthenticated =
    authOverride !== undefined ? authOverride : session !== null;
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const activeRole = roleOverride ?? session?.role ?? storeRole;

  if (activeRole !== "partner") {
    return (
      <Card className="border-amber-200 bg-white py-10">
        <CardContent className="flex flex-col items-center justify-center gap-3 text-center">
          <div className="flex size-11 items-center justify-center rounded-lg border border-amber-200 bg-amber-50 text-amber-800">
            <ShieldAlert className="size-5" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-semibold text-foreground">
              Talent Partner Workspace Inactive
            </h1>
            <p className="max-w-md text-sm text-muted-foreground">
              You are currently signed in with the <strong>Operations</strong>{" "}
              account. Sign out and log in with <strong>Talent Partner</strong>{" "}
              credentials to access{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                /partner
              </code>{" "}
              routes.
            </p>
          </div>
          <Button asChild size="sm" className="mt-1">
            <Link to={getDefaultRouteForRole("operations")}>
              Return to Operations Overview
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return <Outlet />;
}

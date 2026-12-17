import { ShieldAlert } from "lucide-react";
import { Link, Navigate, Outlet } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getDefaultRouteForRole } from "@/services/roleService";
import { useAppStore } from "@/store/useAppStore";
import { useAuthStore } from "@/store/useAuthStore";
import type { UserRole } from "@/types";

interface OperationsRouteGuardProps {
  roleOverride?: UserRole;
  authOverride?: boolean;
}

/**
 * Route-level prototype authorization guard.
 * 1. Redirects unauthenticated visitors to `/login`.
 * 2. Prevents Talent Partners from accessing `/ops*` routes directly.
 * (Client-side prototype enforcement; production requires backend RBAC.)
 */
export function OperationsRouteGuard({
  roleOverride,
  authOverride,
}: OperationsRouteGuardProps = {}) {
  const session = useAuthStore((state) => state.session);
  const storeRole = useAppStore((state) => state.activeRole);

  const isAuthenticated =
    authOverride !== undefined ? authOverride : session !== null;
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const activeRole = roleOverride ?? session?.role ?? storeRole;

  if (activeRole !== "operations") {
    return (
      <Card className="border-rose-200 bg-white py-10">
        <CardContent className="flex flex-col items-center justify-center gap-3 text-center">
          <div className="flex size-11 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700">
            <ShieldAlert className="size-5" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-semibold text-foreground">
              Operations Access Restricted
            </h1>
            <p className="max-w-md text-sm text-muted-foreground">
              Direct access to{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                /ops
              </code>{" "}
              routes is restricted for Talent Partner accounts. Sign out and log
              in with <strong>Operations</strong> credentials to inspect internal
              governance screens.
            </p>
          </div>
          <Button asChild size="sm" className="mt-1">
            <Link to={getDefaultRouteForRole("partner")}>
              Return to My Day
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return <Outlet />;
}

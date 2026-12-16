import { useCallback, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  getAllRoles,
  getDefaultRouteForRole,
  getNavItemsForRole,
  getPageMetaByPathname,
  getRoleConfig,
  inferRoleFromPathname,
} from "@/services/roleService";
import { useAppStore } from "@/store/useAppStore";
import type { UserRole } from "@/types";

export function useRoleNavigation() {
  const navigate = useNavigate();
  const location = useLocation();
  const activeRole = useAppStore((state) => state.activeRole);
  const setActiveRole = useAppStore((state) => state.setActiveRole);

  // Keep active role aligned when navigating directly via URL.
  useEffect(() => {
    const inferredRole = inferRoleFromPathname(location.pathname);
    if (inferredRole && inferredRole !== activeRole) {
      setActiveRole(inferredRole);
    }
  }, [location.pathname, activeRole, setActiveRole]);

  const switchRole = useCallback(
    (nextRole: UserRole) => {
      setActiveRole(nextRole);
      navigate(getDefaultRouteForRole(nextRole));
    },
    [navigate, setActiveRole],
  );

  return {
    activeRole,
    roleConfig: getRoleConfig(activeRole),
    allRoles: getAllRoles(),
    navItems: getNavItemsForRole(activeRole),
    pageMeta: getPageMetaByPathname(location.pathname),
    switchRole,
  };
}

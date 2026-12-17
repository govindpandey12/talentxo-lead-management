import { useLocation } from "react-router-dom";
import {
  getAllRoles,
  getNavItemsForRole,
  getPageMetaByPathname,
  getRoleConfig,
} from "@/services/roleService";
import { useAppStore } from "@/store/useAppStore";

export function useRoleNavigation() {
  const location = useLocation();
  const activeRole = useAppStore((state) => state.activeRole);

  return {
    activeRole,
    roleConfig: getRoleConfig(activeRole),
    allRoles: getAllRoles(),
    navItems: getNavItemsForRole(activeRole),
    pageMeta: getPageMetaByPathname(location.pathname),
  };
}

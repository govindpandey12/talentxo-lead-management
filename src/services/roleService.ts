import { ROLE_CONFIGS, ROLE_LIST } from "@/data/roles";
import { APP_NAV_ITEMS } from "@/lib/navigation";
import type { NavItem, RoleConfig, UserRole } from "@/types";

export function getRoleConfig(role: UserRole): RoleConfig {
  return ROLE_CONFIGS[role];
}

export function getAllRoles(): RoleConfig[] {
  return ROLE_LIST;
}

export function getDefaultRouteForRole(role: UserRole): string {
  return ROLE_CONFIGS[role].defaultRoute;
}

export function getNavItemsForRole(role: UserRole): NavItem[] {
  return APP_NAV_ITEMS.filter((item) => item.role === role);
}

export function inferRoleFromPathname(pathname: string): UserRole | null {
  if (pathname.startsWith("/ops")) {
    return "operations";
  }
  if (pathname.startsWith("/partner")) {
    return "partner";
  }
  return null;
}

export function getPageMetaByPathname(pathname: string): {
  title: string;
  section: string;
} {
  if (pathname.startsWith("/partner/leads/") && pathname !== "/partner/leads/") {
    return { title: "Lead Detail", section: "Talent Partner" };
  }

  if (pathname.startsWith("/partner/jobs/") && pathname !== "/partner/jobs/") {
    return { title: "Job Details", section: "Talent Partner" };
  }

  if (
    pathname.startsWith("/partner/applications/") &&
    pathname !== "/partner/applications/"
  ) {
    return { title: "Application Details", section: "Talent Partner" };
  }

  const matched = APP_NAV_ITEMS.find((item) => item.to === pathname);
  if (matched) {
    return {
      title: matched.label,
      section: ROLE_CONFIGS[matched.role].label,
    };
  }

  return {
    title: "TalentXO Lead Manager",
    section: "Workspace",
  };
}

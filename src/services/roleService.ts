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

export interface PageBreadcrumbMeta {
  title: string;
  section: string;
  sectionTo: string;
  parentLabel?: string;
  parentTo?: string;
}

export function getPageMetaByPathname(pathname: string): PageBreadcrumbMeta {
  if (pathname.startsWith("/partner/leads/") && pathname !== "/partner/leads/") {
    return {
      title: "Lead Detail",
      section: "Talent Partner",
      sectionTo: "/partner/day",
      parentLabel: "Leads",
      parentTo: "/partner/leads",
    };
  }

  if (pathname.startsWith("/partner/jobs/") && pathname !== "/partner/jobs/") {
    return {
      title: "Job Details",
      section: "Talent Partner",
      sectionTo: "/partner/day",
      parentLabel: "Jobs",
      parentTo: "/partner/jobs",
    };
  }

  if (pathname.startsWith("/partner/applications/") && pathname !== "/partner/applications/") {
    return {
      title: "Application Details",
      section: "Talent Partner",
      sectionTo: "/partner/day",
      parentLabel: "Applications",
      parentTo: "/partner/applications",
    };
  }

  if (pathname.startsWith("/ops/leads/") && pathname !== "/ops/leads/") {
    return {
      title: "Lead Detail",
      section: "Operations",
      sectionTo: "/ops",
      parentLabel: "Lead Inventory",
      parentTo: "/ops/leads",
    };
  }

  if (pathname.startsWith("/ops/partners/") && pathname !== "/ops/partners/") {
    return {
      title: "Partner Detail",
      section: "Operations",
      sectionTo: "/ops",
      parentLabel: "Partners",
      parentTo: "/ops/partners",
    };
  }

  if (
    pathname.startsWith("/ops/applications/") &&
    pathname !== "/ops/applications/"
  ) {
    return {
      title: "Application Management",
      section: "Operations",
      sectionTo: "/ops",
      parentLabel: "Applications",
      parentTo: "/ops/applications",
    };
  }

  if (pathname.startsWith("/ops/jobs/") && pathname !== "/ops/jobs/") {
    return {
      title: "Job Management",
      section: "Operations",
      sectionTo: "/ops",
      parentLabel: "Jobs",
      parentTo: "/ops/jobs",
    };
  }

  const matched = APP_NAV_ITEMS.find((item) => item.to === pathname);
  if (matched) {
    return {
      title: matched.label,
      section: ROLE_CONFIGS[matched.role].label,
      sectionTo: ROLE_CONFIGS[matched.role].defaultRoute,
    };
  }

  return {
    title: "TalentXO Lead Manager",
    section: "Workspace",
    sectionTo: "/",
  };
}

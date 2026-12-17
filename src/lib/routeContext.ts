import type { BreadcrumbSegment } from "@/components/common/DetailBreadcrumb";
import type { UserRole } from "@/types";

export interface RouteReturnState {
  backTo?: string;
  backLabel?: string;
  backKind?: "list" | "record";
  recordBreadcrumbLabel?: string;
  recordParentLabel?: string;
  recordParentTo?: string;
}

const VALID_OPS_PREFIXES = [
  "/ops",
  "/ops/leads",
  "/ops/assignments",
  "/ops/partners",
  "/ops/applications",
  "/ops/jobs",
  "/ops/audit",
];

const VALID_PARTNER_PREFIXES = [
  "/partner/day",
  "/partner/jobs",
  "/partner/leads",
  "/partner/applications",
];

/**
 * Strips any nested `returnTo` query parameter from a URL so query chains never grow
 * recursively across multi-hop detail navigation, while preserving all list filter params.
 */
export function stripReturnToParam(pathWithSearch: string): string {
  const [pathname, rawSearch = ""] = pathWithSearch.split("?");
  if (!rawSearch) return pathname;
  const params = new URLSearchParams(rawSearch);
  params.delete("returnTo");
  const cleanSearch = params.toString();
  return cleanSearch ? `${pathname}?${cleanSearch}` : pathname;
}

/**
 * Validates that a return destination stays strictly inside the active role namespace,
 * is not an external/protocol URL, matches a known app route prefix, and does not
 * self-loop back to the current pathname.
 */
export function isSafeSameRoleReturnPath(params: {
  rawPath: unknown;
  allowedRole: UserRole;
  currentPathname: string;
}): boolean {
  const { rawPath, allowedRole, currentPathname } = params;
  if (typeof rawPath !== "string") return false;
  const trimmed = rawPath.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("://")) {
    return false;
  }

  const targetPathname = trimmed.split("?")[0];
  if (!targetPathname || targetPathname === currentPathname) {
    return false;
  }

  const allowedPrefixes =
    allowedRole === "operations" ? VALID_OPS_PREFIXES : VALID_PARTNER_PREFIXES;

  return allowedPrefixes.some(
    (prefix) =>
      targetPathname === prefix || targetPathname.startsWith(`${prefix}/`),
  );
}

/**
 * Builds a React Router `to` + `state` payload for navigating to a related record or
 * detail page while preserving originating context across both SPA navigation and page reloads.
 */
export function buildContextualLink(params: {
  destination: string;
  returnTo: string;
  returnLabel: string;
  allowedRole: UserRole;
  backKind?: "list" | "record";
  recordBreadcrumbLabel?: string;
  recordParentLabel?: string;
  recordParentTo?: string;
}): { to: string; state: RouteReturnState } {
  const {
    destination,
    returnTo,
    returnLabel,
    allowedRole,
    backKind = "record",
    recordBreadcrumbLabel,
    recordParentLabel,
    recordParentTo,
  } = params;

  const cleanReturnTo = stripReturnToParam(returnTo);
  const destPath = destination.split("?")[0];

  if (
    !isSafeSameRoleReturnPath({
      rawPath: cleanReturnTo,
      allowedRole,
      currentPathname: destPath,
    })
  ) {
    return { to: destination, state: {} };
  }

  const [basePath, rawQuery = ""] = destination.split("?");
  const query = new URLSearchParams(rawQuery);
  query.set("returnTo", cleanReturnTo);
  const queryStr = query.toString();

  return {
    to: queryStr ? `${basePath}?${queryStr}` : basePath,
    state: {
      backTo: cleanReturnTo,
      backLabel: returnLabel,
      backKind,
      recordBreadcrumbLabel,
      recordParentLabel,
      recordParentTo,
    },
  };
}

function inferLabelAndKindFromPath(
  path: string,
  allowedRole: UserRole,
): {
  label: string;
  breadcrumbLabel: string;
  kind: "list" | "record";
  parentLabel?: string;
  parentTo?: string;
} {
  const pathname = path.split("?")[0];

  if (allowedRole === "operations") {
    if (pathname === "/ops") {
      return {
        label: "Back to Operations Overview",
        breadcrumbLabel: "Overview",
        kind: "list",
      };
    }
    if (pathname === "/ops/leads") {
      return {
        label: "Back to Lead Inventory",
        breadcrumbLabel: "Lead Inventory",
        kind: "list",
      };
    }
    if (pathname.startsWith("/ops/leads/")) {
      const id = pathname.slice("/ops/leads/".length);
      return {
        label: `Back to Lead (${id})`,
        breadcrumbLabel: `Lead ${id}`,
        kind: "record",
        parentLabel: "Lead Inventory",
        parentTo: "/ops/leads",
      };
    }
    if (pathname === "/ops/assignments") {
      return {
        label: "Back to Assignment Monitor",
        breadcrumbLabel: "Assignments",
        kind: "list",
      };
    }
    if (pathname === "/ops/partners") {
      return {
        label: "Back to Partner Management",
        breadcrumbLabel: "Partners",
        kind: "list",
      };
    }
    if (pathname.startsWith("/ops/partners/")) {
      const id = pathname.slice("/ops/partners/".length);
      return {
        label: `Back to Partner (${id})`,
        breadcrumbLabel: `Partner ${id}`,
        kind: "record",
        parentLabel: "Partners",
        parentTo: "/ops/partners",
      };
    }
    if (pathname === "/ops/applications") {
      return {
        label: "Back to Applications",
        breadcrumbLabel: "Applications",
        kind: "list",
      };
    }
    if (pathname.startsWith("/ops/applications/")) {
      const id = pathname.slice("/ops/applications/".length);
      return {
        label: `Back to Application (${id})`,
        breadcrumbLabel: `App ${id}`,
        kind: "record",
        parentLabel: "Applications",
        parentTo: "/ops/applications",
      };
    }
    if (pathname === "/ops/jobs") {
      return {
        label: "Back to Job Management",
        breadcrumbLabel: "Jobs",
        kind: "list",
      };
    }
    if (pathname.startsWith("/ops/jobs/")) {
      const id = pathname.slice("/ops/jobs/".length);
      return {
        label: `Back to Job (${id})`,
        breadcrumbLabel: `Job ${id}`,
        kind: "record",
        parentLabel: "Jobs",
        parentTo: "/ops/jobs",
      };
    }
    if (pathname === "/ops/audit") {
      return {
        label: "Back to Audit Trail",
        breadcrumbLabel: "Audit Trail",
        kind: "list",
      };
    }
  } else {
    if (pathname === "/partner/day") {
      return {
        label: "Back to My Day",
        breadcrumbLabel: "My Day",
        kind: "list",
      };
    }
    if (pathname === "/partner/jobs") {
      return {
        label: "Back to Explore Opportunities",
        breadcrumbLabel: "Jobs",
        kind: "list",
      };
    }
    if (pathname.startsWith("/partner/jobs/")) {
      const id = pathname.slice("/partner/jobs/".length);
      return {
        label: `Back to Job (${id})`,
        breadcrumbLabel: `Job ${id}`,
        kind: "record",
        parentLabel: "Jobs",
        parentTo: "/partner/jobs",
      };
    }
    if (pathname === "/partner/leads") {
      return {
        label: "Back to Leads",
        breadcrumbLabel: "Leads",
        kind: "list",
      };
    }
    if (pathname.startsWith("/partner/leads/")) {
      const id = pathname.slice("/partner/leads/".length);
      return {
        label: `Back to Lead (${id})`,
        breadcrumbLabel: `Lead ${id}`,
        kind: "record",
        parentLabel: "Leads",
        parentTo: "/partner/leads",
      };
    }
    if (pathname === "/partner/applications") {
      return {
        label: "Back to My Applications",
        breadcrumbLabel: "Applications",
        kind: "list",
      };
    }
    if (pathname.startsWith("/partner/applications/")) {
      const id = pathname.slice("/partner/applications/".length);
      return {
        label: `Back to Application (${id})`,
        breadcrumbLabel: `App ${id}`,
        kind: "record",
        parentLabel: "Applications",
        parentTo: "/partner/applications",
      };
    }
  }

  return { label: "Back", breadcrumbLabel: "Workspace", kind: "list" };
}

/**
 * Resolves both the back button destination and the breadcrumb hierarchy for any
 * detail page, combining in-memory router `state` with `?returnTo=` query fallback
 * so direct reloads preserve originating context while invalid/cross-role URLs are rejected.
 */
export function resolveContextualNavigation(params: {
  state: unknown;
  search: string;
  allowedRole: UserRole;
  currentPathname: string;
  canonicalParentTo: string;
  canonicalParentLabel: string;
  canonicalBackLabel: string;
  currentLabel: string;
}): {
  backTo: string;
  backLabel: string;
  isFromRelatedRecord: boolean;
  breadcrumbs: BreadcrumbSegment[];
} {
  const {
    state,
    search,
    allowedRole,
    currentPathname,
    canonicalParentTo,
    canonicalParentLabel,
    canonicalBackLabel,
    currentLabel,
  } = params;

  const rootSegment: BreadcrumbSegment =
    allowedRole === "operations"
      ? { label: "Operations", to: "/ops" }
      : { label: "Talent Partner", to: "/partner/day" };

  const routeState =
    state && typeof state === "object" ? (state as RouteReturnState) : {};
  const queryReturnTo = new URLSearchParams(search).get("returnTo");

  const rawCandidate =
    typeof routeState.backTo === "string" && routeState.backTo.trim()
      ? routeState.backTo.trim()
      : queryReturnTo ?? "";

  if (
    !isSafeSameRoleReturnPath({
      rawPath: rawCandidate,
      allowedRole,
      currentPathname,
    })
  ) {
    return {
      backTo: canonicalParentTo,
      backLabel: canonicalBackLabel,
      isFromRelatedRecord: false,
      breadcrumbs: [
        rootSegment,
        { label: canonicalParentLabel, to: canonicalParentTo },
        { label: currentLabel },
      ],
    };
  }

  const inferred = inferLabelAndKindFromPath(rawCandidate, allowedRole);
  const backLabel =
    typeof routeState.backLabel === "string" && routeState.backLabel.trim()
      ? routeState.backLabel.trim()
      : inferred.label;
  const kind = routeState.backKind ?? inferred.kind;

  if (kind === "record") {
    const originParentLabel =
      routeState.recordParentLabel ?? inferred.parentLabel;
    const originParentTo = routeState.recordParentTo ?? inferred.parentTo;
    const originLabel =
      routeState.recordBreadcrumbLabel ?? inferred.breadcrumbLabel;

    const crumbs: BreadcrumbSegment[] = [rootSegment];
    if (originParentLabel && originParentTo) {
      crumbs.push({ label: originParentLabel, to: originParentTo });
    }
    crumbs.push({ label: originLabel, to: rawCandidate });
    crumbs.push({ label: currentLabel });

    return {
      backTo: rawCandidate,
      backLabel,
      isFromRelatedRecord: true,
      breadcrumbs: crumbs,
    };
  }

  // Originating from another list (e.g., Assignment Monitor, Audit Trail, My Day, or filtered list)
  const originPath = rawCandidate.split("?")[0];
  const isCanonicalList = originPath === canonicalParentTo;

  const crumbs: BreadcrumbSegment[] = isCanonicalList
    ? [
        rootSegment,
        { label: canonicalParentLabel, to: rawCandidate },
        { label: currentLabel },
      ]
    : [
        rootSegment,
        { label: inferred.breadcrumbLabel, to: rawCandidate },
        { label: currentLabel },
      ];

  return {
    backTo: rawCandidate,
    backLabel,
    isFromRelatedRecord: false,
    breadcrumbs: crumbs,
  };
}

/**
 * Kept as a clean wrapper for callers migrating from `resolveSafeBackDestination`.
 */
export function resolveSafeBackDestination(params: {
  state: unknown;
  search?: string;
  allowedRole: UserRole;
  currentPathname: string;
  fallbackTo: string;
  fallbackLabel: string;
}): { to: string; label: string } {
  const res = resolveContextualNavigation({
    state: params.state,
    search: params.search ?? "",
    allowedRole: params.allowedRole,
    currentPathname: params.currentPathname,
    canonicalParentTo: params.fallbackTo,
    canonicalParentLabel: params.fallbackLabel,
    canonicalBackLabel: params.fallbackLabel,
    currentLabel: "",
  });
  return { to: res.backTo, label: res.backLabel };
}

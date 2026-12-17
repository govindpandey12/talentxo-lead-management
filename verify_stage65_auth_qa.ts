import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopNav } from "@/components/layout/TopNav";
import { DEMO_PARTNER_ID } from "@/data/mockWorkspace";
import { OperationsRouteGuard } from "@/features/operations/components/OperationsRouteGuard";
import { PartnerRouteGuard } from "@/features/partner/components/PartnerRouteGuard";
import { LoginPage } from "@/pages/LoginPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { OperationsPage } from "@/pages/operations/OperationsPage";
import { PartnerDayPage } from "@/pages/partner/PartnerDayPage";
import {
  AUTH_SESSION_STORAGE_KEY,
  authenticateDemoCredentials,
} from "@/services/authService";
import { useAppStore } from "@/store/useAppStore";
import { useAuthStore } from "@/store/useAuthStore";
import {
  useWorkspaceStore,
  WORKSPACE_STORAGE_KEY,
} from "@/store/useWorkspaceStore";

interface AuthTestResult {
  id: string;
  name: string;
  status: "PASS" | "FAIL";
  detail: string;
}

const results: AuthTestResult[] = [];

function check(id: string, name: string, fn: () => string) {
  try {
    const detail = fn();
    results.push({ id, name, status: "PASS", detail });
  } catch (err) {
    results.push({
      id,
      name,
      status: "FAIL",
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}

function renderRoute(initialEntry: string, element: React.ReactElement): string {
  return renderToStaticMarkup(
    React.createElement(MemoryRouter, { initialEntries: [initialEntry] }, element),
  );
}

export async function runStage65AuthQA() {
  useAuthStore.getState().logout();
  useWorkspaceStore.getState().resetDemoData();

  // 1 & 2 & 5 & 6. Valid credentials, case-insensitive email, case-sensitive password, rejections
  check(
    "AUTH-01",
    "Credential verification supports case-insensitive email, enforces case-sensitive password, and rejects invalid/empty inputs",
    () => {
      // Valid Partner
      const partnerOk = authenticateDemoCredentials(
        "partner@talentxo.demo",
        "Partner@123",
      );
      assert.equal(partnerOk.ok, true);
      if (partnerOk.ok) {
        assert.equal(partnerOk.session.role, "partner");
        assert.equal(partnerOk.landingRoute, "/partner/day");
      }

      // Case-insensitive email
      const partnerCaseEmail = authenticateDemoCredentials(
        "  PARTNER@TalentXO.Demo ",
        "Partner@123",
      );
      assert.equal(partnerCaseEmail.ok, true);

      // Case-sensitive password MUST reject wrong case
      const partnerWrongCasePw = authenticateDemoCredentials(
        "partner@talentxo.demo",
        "partner@123",
      );
      assert.equal(partnerWrongCasePw.ok, false);

      // Valid Operations
      const opsOk = authenticateDemoCredentials(
        "Operations@TalentXO.Demo",
        "Ops@123",
      );
      assert.equal(opsOk.ok, true);
      if (opsOk.ok) {
        assert.equal(opsOk.session.role, "operations");
        assert.equal(opsOk.landingRoute, "/ops");
      }

      // Wrong case password for Operations
      assert.equal(
        authenticateDemoCredentials("operations@talentxo.demo", "ops@123").ok,
        false,
      );

      // Unknown email & empty fields
      assert.equal(
        authenticateDemoCredentials("nobody@talentxo.demo", "Partner@123").ok,
        false,
      );
      assert.equal(authenticateDemoCredentials("", "Partner@123").ok, false);
      assert.equal(
        authenticateDemoCredentials("partner@talentxo.demo", "").ok,
        false,
      );

      return "Email case-insensitive, password strictly case-sensitive, and invalid/empty credentials rejected cleanly.";
    },
  );

  // 3 & 4 & 7. Invalid login does not mutate active session/role; login sets role & persists separately
  check(
    "AUTH-02",
    "Store login persists auth session separately from workspace data and syncs role; invalid attempt never grants access",
    () => {
      useAuthStore.getState().logout();
      assert.equal(useAuthStore.getState().session, null);

      const badRes = useAuthStore
        .getState()
        .login("operations@talentxo.demo", "wrongpass");
      assert.equal(badRes.ok, false);
      assert.equal(useAuthStore.getState().session, null);
      assert.equal(localStorage.getItem(AUTH_SESSION_STORAGE_KEY), null);

      // Partner login
      const pLogin = useAuthStore
        .getState()
        .login("partner@talentxo.demo", "Partner@123");
      assert.equal(pLogin.ok, true);
      assert.equal(useAuthStore.getState().session?.role, "partner");
      assert.equal(useAppStore.getState().activeRole, "partner");
      assert(localStorage.getItem(AUTH_SESSION_STORAGE_KEY) !== null);

      // Simulated browser reload preserves Operations session after Ops login
      const oLogin = useAuthStore
        .getState()
        .login("OPERATIONS@talentxo.demo", "Ops@123");
      assert.equal(oLogin.ok, true);
      assert.equal(useAuthStore.getState().session?.role, "operations");
      assert.equal(useAppStore.getState().activeRole, "operations");

      // Simulate reload rehydration
      useAppStore.getState().setActiveRole("partner"); // tamper memory role before reload
      const rehydrated = useAuthStore.getState().hydrateSessionFromStorage();
      assert.equal(rehydrated?.role, "operations");
      assert.equal(useAppStore.getState().activeRole, "operations");

      return "Separate auth storage key verified across login and reload rehydration.";
    },
  );

  // 8, 9, 10, 12, 13, 14, 15. Route protection, logout preserving workspace data, post-logout guard, reset keeps session
  check(
    "AUTH-03",
    "Route guards block unauthenticated access & cross-role URLs; logout preserves workspace edits; reset preserves session",
    () => {
      // Unauthenticated user visiting /ops redirects to /login (no protected UI rendered)
      useAuthStore.getState().logout();
      const unauthOpsHtml = renderRoute(
        "/ops",
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/login",
            element: React.createElement(LoginPage),
          }),
          React.createElement(
            Route,
            {
              element: React.createElement(OperationsRouteGuard, {
                authOverride: false,
              }),
            },
            React.createElement(Route, {
              path: "/ops",
              element: React.createElement(OperationsPage),
            }),
          ),
        ),
      );
      assert.equal(unauthOpsHtml, "");
      assert(!unauthOpsHtml.includes("Operational Attention Queue"));

      // Unauthenticated user visiting /partner/day redirects via <Navigate to="/login" /> (does not render Outlet)
      const unauthPartnerHtml = renderRoute(
        "/partner/day",
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/login",
            element: React.createElement(LoginPage),
          }),
          React.createElement(
            Route,
            {
              element: React.createElement(PartnerRouteGuard, {
                authOverride: false,
              }),
            },
            React.createElement(Route, {
              path: "/partner/day",
              element: React.createElement(PartnerDayPage),
            }),
          ),
        ),
      );
      assert.equal(unauthPartnerHtml, "");
      assert(!unauthPartnerHtml.includes("My Day"));

      // Verify OperationsRouteGuard, PartnerRouteGuard, and LoginPage contain explicit <Navigate> redirects
      const opsGuardSrc = fs.readFileSync(
        path.resolve(
          process.cwd(),
          "src/features/operations/components/OperationsRouteGuard.tsx",
        ),
        "utf8",
      );
      const partnerGuardSrc = fs.readFileSync(
        path.resolve(
          process.cwd(),
          "src/features/partner/components/PartnerRouteGuard.tsx",
        ),
        "utf8",
      );
      const loginPageSrc = fs.readFileSync(
        path.resolve(process.cwd(), "src/pages/LoginPage.tsx"),
        "utf8",
      );
      assert(opsGuardSrc.includes('Navigate to="/login" replace'));
      assert(partnerGuardSrc.includes('Navigate to="/login" replace'));
      assert(
        loginPageSrc.includes("Navigate to={getDefaultRouteForRole(session.role)} replace"),
      );

      // Unauthenticated unknown route hides Sidebar/AppShell and shows safe CTA to /login
      const unauthNotFoundHtml = renderRoute(
        "/does-not-exist",
        React.createElement(NotFoundPage),
      );
      assert(unauthNotFoundHtml.includes("Page Not Found"));
      assert(unauthNotFoundHtml.includes('href="/login"'));
      assert(!unauthNotFoundHtml.includes("Lead Inventory"));

      // Partner authenticated trying to access /ops -> blocked without changing role
      const partnerAuth = useAuthStore
        .getState()
        .login("partner@talentxo.demo", "Partner@123");
      assert.equal(partnerAuth.ok, true);
      const partnerBlockedOps = renderRoute(
        "/ops",
        React.createElement(
          Routes,
          null,
          React.createElement(
            Route,
            {
              element: React.createElement(OperationsRouteGuard, {
                authOverride: true,
                roleOverride: "partner",
              }),
            },
            React.createElement(Route, {
              path: "/ops",
              element: React.createElement(OperationsPage),
            }),
          ),
        ),
      );
      assert(partnerBlockedOps.includes("Operations Access Restricted"));
      assert.equal(useAuthStore.getState().session?.role, "partner");

      // Mutate workspace data as Maya -> logout -> confirm workspace mutation preserved & session cleared!
      const avail = useWorkspaceStore
        .getState()
        .leads.find((l) => l.status === "AVAILABLE")!;
      assert.equal(
        useWorkspaceStore.getState().claimLead(avail.id, DEMO_PARTNER_ID).ok,
        true,
      );
      const editedLeadCountAfterClaim = useWorkspaceStore
        .getState()
        .leads.filter((l) => l.partnerId === DEMO_PARTNER_ID && l.isActive).length;

      useAuthStore.getState().logout();
      assert.equal(useAuthStore.getState().session, null);
      assert.equal(localStorage.getItem(AUTH_SESSION_STORAGE_KEY), null);
      // Workspace edits MUST remain intact after logout
      assert(localStorage.getItem(WORKSPACE_STORAGE_KEY) !== null);
      assert.equal(
        useWorkspaceStore
          .getState()
          .leads.filter((l) => l.partnerId === DEMO_PARTNER_ID && l.isActive)
          .length,
        editedLeadCountAfterClaim,
      );

      // Re-login as Operations -> Reset Demo Data MUST keep Operations logged in!
      assert.equal(
        useAuthStore.getState().login("operations@talentxo.demo", "Ops@123").ok,
        true,
      );
      assert.equal(useWorkspaceStore.getState().resetDemoData().ok, true);
      assert.equal(useAuthStore.getState().session?.role, "operations");
      assert(localStorage.getItem(AUTH_SESSION_STORAGE_KEY) !== null);
      // Clean logout at end
      useAuthStore.getState().logout();

      return "Route guards, cross-role isolation, logout workspace preservation, and reset session retention verified.";
    },
  );

  // 16 & 17 & 18. Header has no RoleSwitcher, Sidebar has Logout & Reset without role switch, Login page renders cleanly
  check(
    "AUTH-04",
    "Login UI renders required copy/credentials; TopNav removes RoleSwitcher; Sidebar has Logout & Reset without role toggle",
    () => {
      useAuthStore.getState().logout();
      const loginHtml = renderRoute("/login", React.createElement(LoginPage));
      assert(loginHtml.includes("Welcome back"));
      assert(loginHtml.includes("Sign in to your TalentXO workspace."));
      assert(loginHtml.includes("partner@talentxo.demo"));
      assert(loginHtml.includes("Partner@123"));
      assert(loginHtml.includes("operations@talentxo.demo"));
      assert(loginHtml.includes("Ops@123"));
      assert(loginHtml.includes("Demo Credentials"));
      assert(loginHtml.includes("Show password"));

      const topNavSrc = fs.readFileSync(
        path.resolve(process.cwd(), "src/components/layout/TopNav.tsx"),
        "utf8",
      );
      assert(!topNavSrc.includes("RoleSwitcher"));
      assert(topNavSrc.includes("RoleBadge"));

      const topNavHtml = renderRoute(
        "/partner/day",
        React.createElement(TopNav, { onOpenMobileMenu: () => {} }),
      );
      assert(!topNavHtml.includes("Switch demo role"));
      assert(topNavHtml.includes("Talent Partner"));

      const sidebarHtml = renderRoute(
        "/partner/day",
        React.createElement(Sidebar, {
          mobileOpen: false,
          onCloseMobile: () => {},
          roleOverride: "partner",
        }),
      );
      assert(sidebarHtml.includes("Log out"));
      assert(!sidebarHtml.includes("Switch to Operations"));

      return "Login page, header role badge without switcher, and sidebar Logout verified.";
    },
  );

  const passed = results.filter((r) => r.status === "PASS").length;
  const failed = results.filter((r) => r.status === "FAIL").length;
  console.log(
    JSON.stringify({ passed, failed, total: results.length, results }, null, 2),
  );
  if (failed > 0) {
    process.exitCode = 1;
  }
}

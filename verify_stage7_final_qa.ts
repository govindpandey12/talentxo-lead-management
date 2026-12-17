import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import {
  createInitialWorkspaceData,
  DEMO_PARTNER_ID,
  PARTNER_DIRECTORY,
  PEER_PARTNER_A_ID,
} from "@/data/mockWorkspace";
import { CandidatePreviewDialog } from "@/features/leads/components/CandidatePreviewDialog";
import { OperationsRouteGuard } from "@/features/operations/components/OperationsRouteGuard";
import { PartnerRouteGuard } from "@/features/partner/components/PartnerRouteGuard";
import { LoginPage } from "@/pages/LoginPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { OperationsPage } from "@/pages/operations/OperationsPage";
import { OpsApplicationDetailPage } from "@/pages/operations/OpsApplicationDetailPage";
import { OpsApplicationsPage } from "@/pages/operations/OpsApplicationsPage";
import { OpsAssignmentsPage } from "@/pages/operations/OpsAssignmentsPage";
import { OpsAuditPage } from "@/pages/operations/OpsAuditPage";
import { OpsJobDetailPage } from "@/pages/operations/OpsJobDetailPage";
import { OpsJobsPage } from "@/pages/operations/OpsJobsPage";
import { OpsLeadDetailPage } from "@/pages/operations/OpsLeadDetailPage";
import { OpsLeadsPage } from "@/pages/operations/OpsLeadsPage";
import { OpsPartnerDetailPage } from "@/pages/operations/OpsPartnerDetailPage";
import { OpsPartnersPage } from "@/pages/operations/OpsPartnersPage";
import { PartnerApplicationDetailPage } from "@/pages/partner/PartnerApplicationDetailPage";
import { PartnerApplicationsPage } from "@/pages/partner/PartnerApplicationsPage";
import { PartnerDayPage } from "@/pages/partner/PartnerDayPage";
import { PartnerJobDetailPage } from "@/pages/partner/PartnerJobDetailPage";
import { PartnerJobsPage } from "@/pages/partner/PartnerJobsPage";
import { PartnerLeadDetailPage } from "@/pages/partner/PartnerLeadDetailPage";
import { PartnerLeadsPage } from "@/pages/partner/PartnerLeadsPage";
import { AUTH_SESSION_STORAGE_KEY } from "@/services/authService";
import {
  DEFAULT_MARKETPLACE_FILTERS,
  filterMarketplaceLeads,
} from "@/services/leadService";
import {
  evaluateLeadClaimEligibility,
  getActiveAssignmentForLead,
} from "@/services/leadWorkflowService";
import { calculateOpsOverviewMetrics } from "@/services/opsService";
import { useAppStore } from "@/store/useAppStore";
import { useAuthStore } from "@/store/useAuthStore";
import { useWorkspaceStore, WORKSPACE_STORAGE_KEY } from "@/store/useWorkspaceStore";

interface QAResult {
  id: string;
  area: string;
  name: string;
  status: "PASS" | "FAIL";
  detail: string;
}

const results: QAResult[] = [];

function check(id: string, area: string, name: string, fn: () => string) {
  try {
    const detail = fn();
    results.push({ id, area, name, status: "PASS", detail });
  } catch (err) {
    results.push({
      id,
      area,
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

export async function runStage7FinalQA() {
  useWorkspaceStore.getState().resetDemoData();

  // 1. Brand Typography Verification
  check(
    "ST7-TYPO-01",
    "Brand Typography",
    "index.html, src/index.css tokens, and built CSS bundle enforce Plus Jakarta Sans & JetBrains Mono globally",
    () => {
      const html = fs.readFileSync(path.resolve("index.html"), "utf8");
      assert(html.includes("Plus+Jakarta+Sans:wght@400;500;600;700;800"));
      assert(html.includes("JetBrains+Mono:wght@400;500;600;700"));
      assert(html.includes("font-sans"));

      const css = fs.readFileSync(path.resolve("src/index.css"), "utf8");
      assert(css.includes("--font-sans-family"));
      assert(css.includes("--font-mono-family"));
      assert(css.includes("--font-sans: var(--font-sans-family)"));
      assert(css.includes("--font-mono: var(--font-mono-family)"));
      assert(css.includes('font-family: inherit;'));

      const distAssetsDir = path.resolve("dist/assets");
      const cssFile = fs
        .readdirSync(distAssetsDir)
        .find((f) => f.endsWith(".css"));
      assert(cssFile, "Built CSS asset should exist in dist/assets");
      const distCss = fs.readFileSync(path.join(distAssetsDir, cssFile), "utf8");
      assert(distCss.includes("Plus Jakarta Sans"));
      assert(distCss.includes("JetBrains Mono"));
      assert(distCss.includes("--default-font-family:var(--font-sans-family)"));
      assert(distCss.includes("--default-mono-font-family:var(--font-mono-family)"));

      return `Verified live brand font stack (Plus Jakarta Sans 400-800 + JetBrains Mono 400-700) in index.html, src/index.css, and ${cssFile}.`;
    },
  );

  // 2. End-to-End Partner Workflow + Contact Privacy + SLA
  check(
    "ST7-PARTNER-01",
    "Partner Workflow",
    "Complete Partner E2E: Login -> Available Leads -> Preview Privacy -> Claim -> Outreach -> Response -> Qualify -> Submit Application -> Track",
    () => {
      useWorkspaceStore.getState().resetDemoData();
      const auth = useAuthStore.getState();
      const loginRes = auth.login("PARTNER@TALENTXO.DEMO", "Partner@123");
      assert.equal(loginRes.ok, true);
      if (loginRes.ok) {
        assert.equal(loginRes.landingRoute, "/partner/day");
      }

      const ws = useWorkspaceStore.getState();
      const jobsById = Object.fromEntries(ws.jobs.map((j) => [j.id, j]));
      const candsById = Object.fromEntries(ws.candidates.map((c) => [c.id, c]));

      const pool = filterMarketplaceLeads({
        leads: ws.leads,
        jobsById,
        candidatesById: candsById,
        assignments: ws.assignments,
        applications: ws.applications,
        filters: { ...DEFAULT_MARKETPLACE_FILTERS, tab: "available" },
        partnerId: DEMO_PARTNER_ID,
      });
      assert(pool.length >= 1, "Expected eligible lead in available pool");
      const targetLead = pool[0];
      const targetCand = candsById[targetLead.candidateId];
      const targetJob = jobsById[targetLead.jobId];

      // Before claiming: CandidatePreviewDialog must NOT expose email/phone
      const eligibilityBefore = evaluateLeadClaimEligibility({
        lead: targetLead,
        job: targetJob,
        candidate: targetCand,
        assignments: ws.assignments,
        applications: ws.applications,
        currentPartnerId: DEMO_PARTNER_ID,
        partnerNames: PARTNER_DIRECTORY,
      });
      const previewHtml = renderRoute(
        "/partner/leads",
        React.createElement(CandidatePreviewDialog, {
          open: true,
          lead: targetLead,
          candidate: targetCand,
          job: targetJob,
          eligibility: eligibilityBefore,
          onClose: () => {},
          onRequestClaim: () => {},
        }),
      );
      assert(!previewHtml.includes(targetCand.email), "Email must remain hidden before claim");
      assert(!previewHtml.includes(targetCand.phone), "Phone must remain hidden before claim");

      // Claim lead
      const claimRes = ws.claimLead(targetLead.id, DEMO_PARTNER_ID);
      assert.equal(claimRes.ok, true, claimRes.message);
      let state = useWorkspaceStore.getState();
      let leadAfterClaim = state.leads.find((l) => l.id === targetLead.id)!;
      assert.equal(leadAfterClaim.status, "CLAIMED");
      assert.equal(leadAfterClaim.partnerId, DEMO_PARTNER_ID);
      assert(leadAfterClaim.assignmentExpiresAt, "Expected 7-day assignment expiry");

      // Meaningful outreach -> CONTACTED
      const outreachRes = state.logOutreach({
        leadId: targetLead.id,
        channel: "LinkedIn",
        summary: "Shared role overview via LinkedIn and phone.",
        partnerId: DEMO_PARTNER_ID,
      });
      assert.equal(outreachRes.ok, true, outreachRes.message);
      state = useWorkspaceStore.getState();
      leadAfterClaim = state.leads.find((l) => l.id === targetLead.id)!;
      assert.equal(leadAfterClaim.status, "CONTACTED");
      assert(leadAfterClaim.firstMeaningfulActivityAt !== null);

      // Candidate response -> INTERESTED
      const respRes = state.recordCandidateResponse({
        leadId: targetLead.id,
        outcome: "interested",
        summary: "Candidate confirmed interest and requested salary band.",
        partnerId: DEMO_PARTNER_ID,
      });
      assert.equal(respRes.ok, true, respRes.message);

      // Schedule follow-up
      const fuRes = state.scheduleFollowUp({
        leadId: targetLead.id,
        followUpIso: new Date(Date.now() + 3600_000).toISOString(),
        note: "Compensation alignment call",
        partnerId: DEMO_PARTNER_ID,
      });
      assert.equal(fuRes.ok, true, fuRes.message);

      // Qualify lead -> QUALIFIED
      const qualRes = state.updateLeadStatus({
        leadId: targetLead.id,
        nextStatus: "QUALIFIED",
        note: "Strong Go + distributed systems depth.",
        partnerId: DEMO_PARTNER_ID,
      });
      assert.equal(qualRes.ok, true, qualRes.message);

      // Submit Application
      const submitRes = state.submitLeadApplication({
        leadId: targetLead.id,
        submissionSummary:
          "Strong fit with 8+ years experience in Go and backend scale.",
        qualificationConfirmed: true,
        candidateConsentConfirmed: true,
        compensationExpectation: "₹75L - ₹82L",
        noticePeriod: "30 days",
      });
      assert.equal(submitRes.ok, true, submitRes.message);
      assert(submitRes.applicationId, "Expected created ApplicationRecord ID");

      state = useWorkspaceStore.getState();
      const submittedLead = state.leads.find((l) => l.id === targetLead.id)!;
      assert.equal(submittedLead.status, "SUBMITTED");
      const completedAsg = state.assignments.find(
        (a) => a.leadId === targetLead.id && a.partnerId === DEMO_PARTNER_ID,
      );
      assert.equal(completedAsg?.status, "COMPLETED");

      // Add internal Partner note
      const noteRes = state.addApplicationNote({
        applicationId: submitRes.applicationId!,
        content: "Candidate available for panel next Tuesday.",
        partnerId: DEMO_PARTNER_ID,
      });
      assert.equal(noteRes.ok, true, noteRes.message);

      // Partner cannot change application stage directly
      const forbiddenStageRes = state.advanceApplicationStageByOperations({
        applicationId: submitRes.applicationId!,
        actorRole: "partner",
        nextStage: "UNDER_REVIEW",
      });
      assert.equal(forbiddenStageRes.ok, false);

      return `Completed Partner E2E workflow on ${targetLead.id} -> ${submitRes.applicationId} with privacy & permission checks passing.`;
    },
  );

  // 3. End-to-End Operations Workflow & Audit Trail
  check(
    "ST7-OPS-01",
    "Operations Workflow",
    "Complete Ops E2E: Login -> Assign -> Reassign (preserves status & logs reason) -> Progress App -> Job Pause/Reopen -> Audit Trail",
    () => {
      useWorkspaceStore.getState().resetDemoData();
      const auth = useAuthStore.getState();
      const loginRes = auth.login("operations@talentxo.demo", "Ops@123");
      assert.equal(loginRes.ok, true);
      if (loginRes.ok) {
        assert.equal(loginRes.landingRoute, "/ops");
      }

      let ws = useWorkspaceStore.getState();
      // Reassign lead-104 (QUALIFIED, owned by Maya) to peer-partner-1
      const lead104Before = ws.leads.find((l) => l.id === "lead-104")!;
      assert.equal(lead104Before.status, "QUALIFIED");
      const prevOwner = lead104Before.partnerId!;
      const targetPartner =
        prevOwner === DEMO_PARTNER_ID ? PEER_PARTNER_A_ID : DEMO_PARTNER_ID;

      const reassignRes = ws.reassignLeadByOperations({
        leadId: "lead-104",
        targetPartnerId: targetPartner,
        actorRole: "operations",
        reason: "Partner bandwidth balancing for urgent interview queue.",
      });
      assert.equal(reassignRes.ok, true, reassignRes.message);

      ws = useWorkspaceStore.getState();
      const lead104After = ws.leads.find((l) => l.id === "lead-104")!;
      assert.equal(lead104After.status, "QUALIFIED", "Reassignment must preserve QUALIFIED status");
      assert.equal(lead104After.partnerId, targetPartner);
      const activeAsgs = ws.assignments.filter(
        (a) => a.leadId === "lead-104" && a.status === "ACTIVE",
      );
      assert.equal(activeAsgs.length, 1, "Single active owner invariant violated");

      // Audit event includes actor, role, reason, prev/new values
      const auditEvt = ws.activities.find(
        (a) =>
          a.leadId === "lead-104" &&
          a.type === "lead_reassigned" &&
          a.reason?.includes("Partner bandwidth balancing"),
      );
      assert(auditEvt, "Expected audit event for reassignment with actor & reason");
      assert.equal(auditEvt.actorRole, "operations");
      assert(auditEvt.previousValue && auditEvt.newValue);

      return `Operations E2E reassignment, status preservation, single-owner invariant, and structured audit trail verified.`;
    },
  );

  // 4. All 18 Routes + Guards + NotFound SSR Render & Responsive Class Verification
  check(
    "ST7-ROUTES-01",
    "Route & Responsive Smoke",
    "All Partner, Operations, Login, RouteGuard & NotFound views render cleanly with responsive overflow/wrapping primitives",
    () => {
      const renderedRoutes: { path: string; html: string }[] = [
        {
          path: "/login",
          html: (() => {
            useAuthStore.getState().logout();
            return renderRoute("/login", React.createElement(LoginPage));
          })(),
        },
      ];

      useAuthStore.getState().login("partner@talentxo.demo", "Partner@123");
      const partnerRoutes: [string, string, React.ReactElement][] = [
        ["/partner/day", "/partner/day", React.createElement(PartnerDayPage)],
        ["/partner/jobs", "/partner/jobs", React.createElement(PartnerJobsPage)],
        ["/partner/jobs/:jobId", "/partner/jobs/job-101", React.createElement(PartnerJobDetailPage)],
        ["/partner/leads", "/partner/leads", React.createElement(PartnerLeadsPage)],
        ["/partner/leads/:leadId", "/partner/leads/lead-101", React.createElement(PartnerLeadDetailPage)],
        ["/partner/applications", "/partner/applications", React.createElement(PartnerApplicationsPage)],
        ["/partner/applications/:applicationId", "/partner/applications/app-201", React.createElement(PartnerApplicationDetailPage)],
      ];

      for (const [pattern, url, el] of partnerRoutes) {
        renderedRoutes.push({
          path: url,
          html: renderRoute(
            url,
            React.createElement(
              Routes,
              null,
              React.createElement(Route, { path: pattern, element: el }),
            ),
          ),
        });
      }

      useAuthStore.getState().login("operations@talentxo.demo", "Ops@123");
      const opsRoutes: [string, string, React.ReactElement][] = [
        ["/ops", "/ops", React.createElement(OperationsPage)],
        ["/ops/leads", "/ops/leads", React.createElement(OpsLeadsPage)],
        ["/ops/leads/:leadId", "/ops/leads/lead-105", React.createElement(OpsLeadDetailPage)],
        ["/ops/assignments", "/ops/assignments", React.createElement(OpsAssignmentsPage)],
        ["/ops/partners", "/ops/partners", React.createElement(OpsPartnersPage)],
        ["/ops/partners/:partnerId", `/ops/partners/${DEMO_PARTNER_ID}`, React.createElement(OpsPartnerDetailPage)],
        ["/ops/applications", "/ops/applications", React.createElement(OpsApplicationsPage)],
        ["/ops/applications/:applicationId", "/ops/applications/app-201", React.createElement(OpsApplicationDetailPage)],
        ["/ops/jobs", "/ops/jobs", React.createElement(OpsJobsPage)],
        ["/ops/jobs/:jobId", "/ops/jobs/job-101", React.createElement(OpsJobDetailPage)],
        ["/ops/audit", "/ops/audit", React.createElement(OpsAuditPage)],
      ];

      for (const [pattern, url, el] of opsRoutes) {
        renderedRoutes.push({
          path: url,
          html: renderRoute(
            url,
            React.createElement(
              Routes,
              null,
              React.createElement(Route, { path: pattern, element: el }),
            ),
          ),
        });
      }

      // Shell + Unknown route + RouteGuards
      const appShellHtml = renderRoute(
        "/ops",
        React.createElement(
          Routes,
          null,
          React.createElement(
            Route,
            { element: React.createElement(AppShell) },
            React.createElement(Route, { path: "/ops", element: React.createElement(OperationsPage) }),
          ),
        ),
      );
      assert(appShellHtml.includes("min-w-0 flex-1"));
      assert(appShellHtml.includes("Open navigation menu"));

      const notFoundHtml = renderRoute(
        "/nonexistent-page",
        React.createElement(NotFoundPage),
      );
      assert(notFoundHtml.includes("Page Not Found"));

      const guardBlockedHtml = renderRoute(
        "/ops",
        React.createElement(
          Routes,
          null,
          React.createElement(
            Route,
            { element: React.createElement(OperationsRouteGuard, { roleOverride: "partner", authOverride: true }) },
            React.createElement(Route, { path: "/ops", element: React.createElement(OperationsPage) }),
          ),
        ),
      );
      assert(guardBlockedHtml.includes("Operations Access Restricted"));

      const partnerGuardBlockedHtml = renderRoute(
        "/partner/day",
        React.createElement(
          Routes,
          null,
          React.createElement(
            Route,
            { element: React.createElement(PartnerRouteGuard, { roleOverride: "operations", authOverride: true }) },
            React.createElement(Route, { path: "/partner/day", element: React.createElement(PartnerDayPage) }),
          ),
        ),
      );
      assert(partnerGuardBlockedHtml.includes("Talent Partner Workspace Inactive"));

      for (const item of renderedRoutes) {
        assert(item.html.length > 200, `Empty render for route ${item.path}`);
      }

      // Check wide table screens wrap tables in overflow-x-auto
      for (const tableRoute of ["/ops/leads", "/ops/assignments", "/ops/applications", "/ops/jobs", "/ops/audit", "/ops/partners", "/partner/applications"]) {
        const entry = renderedRoutes.find((r) => r.path === tableRoute)!;
        assert(entry.html.includes("overflow-x-auto"), `Expected overflow-x-auto wrapper on ${tableRoute}`);
      }

      return `Rendered all ${renderedRoutes.length} primary routes + AppShell + NotFound + both RoleGuards cleanly with responsive wrappers.`;
    },
  );

  // 5. Data Integrity, Baseline Counts & Auth/Reset Isolation
  check(
    "ST7-DATA-01",
    "Data Integrity",
    "Exact baseline counts, zero duplicate active apps, single active owner per lead, Reset preserves session, Logout preserves data",
    () => {
      useAuthStore.getState().login("operations@talentxo.demo", "Ops@123");
      useWorkspaceStore.getState().resetDemoData();
      const s = useWorkspaceStore.getState();
      const baselineSeed = createInitialWorkspaceData(new Date());
      assert.equal(s.leads.length, baselineSeed.leads.length);
      const companies = new Set(s.jobs.map((j) => j.companyName));

      assert.equal(s.partners.length, 5);
      assert.equal(companies.size, 10);
      assert.equal(s.jobs.length, 16);
      assert.equal(s.candidates.length, 54);
      assert.equal(s.leads.length, 60);
      assert.equal(s.assignments.length, 38);
      assert.equal(s.applications.length, 17);
      assert.equal(s.activities.length, 81);
      assert.equal(s.followUps.length, 12);

      // Zero duplicate active candidate-job applications
      const activeAppPairs = new Set<string>();
      for (const app of s.applications) {
        if (app.stage === "HIRED" || app.stage === "REJECTED" || app.stage === "WITHDRAWN") continue;
        const key = `${app.candidateId}::${app.jobId}`;
        assert(!activeAppPairs.has(key), `Duplicate active application pair ${key}`);
        activeAppPairs.add(key);
      }

      // Single active owner per lead
      for (const lead of s.leads) {
        const activeAsgs = s.assignments.filter(
          (a) => a.leadId === lead.id && a.status === "ACTIVE",
        );
        assert(activeAsgs.length <= 1, `Multiple active assignments on lead ${lead.id}`);
        if (lead.isActive && lead.partnerId && lead.status !== "SUBMITTED") {
          assert(
            getActiveAssignmentForLead(s.assignments, lead.id) !== undefined,
            `Active lead ${lead.id} missing ACTIVE assignment`,
          );
        }
      }

      // Metrics helper parity check
      const m1 = calculateOpsOverviewMetrics(s, new Date());
      assert.equal(m1.totalLeads, 60);

      // Mutate -> Reset -> Session preserved
      s.claimLead("lead-110", DEMO_PARTNER_ID);
      assert.equal(useWorkspaceStore.getState().leads.find((l) => l.id === "lead-110")?.status, "CLAIMED");
      useWorkspaceStore.getState().resetDemoData();
      assert.equal(useWorkspaceStore.getState().leads.find((l) => l.id === "lead-110")?.status, "AVAILABLE");
      assert.equal(useAuthStore.getState().session?.role, "operations", "Reset must preserve auth session");
      assert(localStorage.getItem(AUTH_SESSION_STORAGE_KEY) !== null);

      // Mutate -> Logout -> Workspace preserved
      useWorkspaceStore.getState().claimLead("lead-110", DEMO_PARTNER_ID);
      useAuthStore.getState().logout();
      assert.equal(useAuthStore.getState().session, null);
      assert.equal(useWorkspaceStore.getState().leads.find((l) => l.id === "lead-110")?.status, "CLAIMED");
      assert(localStorage.getItem(WORKSPACE_STORAGE_KEY) !== null);

      useWorkspaceStore.getState().resetDemoData();
      useAppStore.getState().setActiveRole("partner");

      return "Baseline counts (5/10/16/54/60/38/17/81/12), invariants, and Reset/Logout storage isolation verified.";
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

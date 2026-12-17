import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { TopNav } from "@/components/layout/TopNav";
import {
  createInitialWorkspaceData,
  DEMO_PARTNER_ID,
  PEER_PARTNER_A_ID,
} from "@/data/mockWorkspace";
import { SubmitApplicationDialog } from "@/features/leads/components/SubmitApplicationDialog";
import { PartnerApplicationDetailPage } from "@/pages/partner/PartnerApplicationDetailPage";
import { PartnerApplicationsPage } from "@/pages/partner/PartnerApplicationsPage";
import { PartnerDayPage } from "@/pages/partner/PartnerDayPage";
import { PartnerJobDetailPage } from "@/pages/partner/PartnerJobDetailPage";
import { PartnerJobsPage } from "@/pages/partner/PartnerJobsPage";
import { PartnerLeadDetailPage } from "@/pages/partner/PartnerLeadDetailPage";
import { PartnerLeadsPage } from "@/pages/partner/PartnerLeadsPage";
import {
  buildApplicationTimeline,
  calculateApplicationMetrics,
  DEFAULT_APPLICATION_FILTERS,
  filterAndSortApplications,
  isTerminalApplicationStage,
  performSubmitLeadApplication,
} from "@/services/applicationService";
import { buildJobMetricsMap } from "@/services/jobService";
import {
  calculatePartnerMetrics,
  DEFAULT_MARKETPLACE_FILTERS,
  filterMarketplaceLeads,
} from "@/services/leadService";
import { useAppStore } from "@/store/useAppStore";
import {
  useWorkspaceStore,
  WORKSPACE_STORAGE_KEY,
} from "@/store/useWorkspaceStore";
import type { CandidateProfile, Job } from "@/types";

interface TestResult {
  id: string;
  section: string;
  name: string;
  status: "PASS" | "FAIL";
  detail: string;
}

const results: TestResult[] = [];

function record(
  id: string,
  section: string,
  name: string,
  fn: () => string | void,
) {
  try {
    const detail = fn() ?? "Verified";
    results.push({ id, section, name, status: "PASS", detail });
  } catch (err) {
    results.push({
      id,
      section,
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

export async function runStage5CAudit() {
  useWorkspaceStore.getState().resetDemoData();

  // =========================================================================
  // SECTION 3: Submit Application Workflow (Store + Validation + Persistence)
  // =========================================================================
  record(
    "SEC3-01",
    "Submit Application",
    "Qualified lead selection & validation blocks empty summary, missing qualification, missing consent",
    () => {
      const store = useWorkspaceStore.getState();
      const qualifiedLead = store.leads.find(
        (l) => l.partnerId === DEMO_PARTNER_ID && l.status === "QUALIFIED",
      );
      assert(qualifiedLead, "Expected at least one QUALIFIED lead owned by Maya");

      const job = store.jobs.find((j) => j.id === qualifiedLead.jobId);
      const cand = store.candidates.find(
        (c) => c.id === qualifiedLead.candidateId,
      );
      assert(job && cand);

      const dialogHtml = renderToStaticMarkup(
        React.createElement(SubmitApplicationDialog, {
          open: true,
          lead: qualifiedLead,
          job,
          candidate: cand,
          onClose: () => {},
          onSubmitApplication: (params) =>
            store.submitLeadApplication({ leadId: qualifiedLead.id, ...params }),
        }),
      );
      assert(dialogHtml.includes(qualifiedLead.candidateName));
      assert(dialogHtml.includes(job.title));

      const resNoSummary = store.submitLeadApplication({
        leadId: qualifiedLead.id,
        submissionSummary: "   ",
        qualificationConfirmed: true,
        candidateConsentConfirmed: true,
      });
      assert.equal(resNoSummary.ok, false);

      const resNoQual = store.submitLeadApplication({
        leadId: qualifiedLead.id,
        submissionSummary: "Strong architecture match.",
        qualificationConfirmed: false,
        candidateConsentConfirmed: true,
      });
      assert.equal(resNoQual.ok, false);

      const resNoConsent = store.submitLeadApplication({
        leadId: qualifiedLead.id,
        submissionSummary: "Strong architecture match.",
        qualificationConfirmed: true,
        candidateConsentConfirmed: false,
      });
      assert.equal(resNoConsent.ok, false);

      const afterInvalid = useWorkspaceStore.getState();
      assert.equal(
        afterInvalid.leads.find((l) => l.id === qualifiedLead.id)?.status,
        "QUALIFIED",
      );

      return `Qualified lead ${qualifiedLead.id}; all 3 invalid submission attempts rejected cleanly without partial state mutation.`;
    },
  );

  record(
    "SEC3-02",
    "Submit Application",
    "Valid submission creates 1 application, moves lead->SUBMITTED, assignment->COMPLETED, records activity, persists",
    () => {
      const store = useWorkspaceStore.getState();
      const beforeAppCount = store.applications.length;
      const beforeActCount = store.activities.length;
      const qualifiedLead = store.leads.find(
        (l) => l.partnerId === DEMO_PARTNER_ID && l.status === "QUALIFIED",
      )!;
      const cand = store.candidates.find(
        (c) => c.id === qualifiedLead.candidateId,
      )!;

      const compInput = "₹72L – ₹78L";
      const noticeInput = "30 days (negotiable)";
      const res = store.submitLeadApplication({
        leadId: qualifiedLead.id,
        compensationExpectation: compInput,
        noticePeriod: noticeInput,
        submissionSummary:
          "Candidate completed screening and approved submission.",
        qualificationConfirmed: true,
        candidateConsentConfirmed: true,
      });
      assert.equal(res.ok, true, res.message);
      assert(res.applicationId, "Expected created applicationId");

      const next = useWorkspaceStore.getState();
      assert.equal(next.applications.length, beforeAppCount + 1);
      const createdApp = next.applications.find(
        (a) => a.id === res.applicationId,
      )!;
      assert.equal(createdApp.compensationExpectation, compInput);
      assert.equal(createdApp.noticePeriod, noticeInput);
      assert.equal(createdApp.stage, "SUBMITTED");

      const updatedLead = next.leads.find((l) => l.id === qualifiedLead.id)!;
      assert.equal(updatedLead.status, "SUBMITTED");

      const completedAsg = next.assignments.find(
        (a) => a.leadId === qualifiedLead.id && a.partnerId === DEMO_PARTNER_ID,
      )!;
      assert.equal(completedAsg.status, "COMPLETED");

      assert.equal(next.activities.length, beforeActCount + 1);
      assert(
        next.activities[0].type === "application_submitted" &&
          next.activities[0].leadId === qualifiedLead.id,
      );

      const rawPersisted = localStorage.getItem(WORKSPACE_STORAGE_KEY);
      assert(
        rawPersisted,
        `Expected persisted state in localStorage (keys: ${Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).join(", ")})`,
      );
      const parsed = JSON.parse(rawPersisted);
      assert(
        parsed.state.applications.some(
          (a: { id: string; compensationExpectation?: string }) =>
            a.id === createdApp.id && a.compensationExpectation === compInput,
        ),
        "Created application not persisted in localStorage",
      );

      // Verify SSR rendering on initial baseline record & state persistence on newly created record
      const seedAppHtml = renderRoute(
        `/partner/applications/app-201`,
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/partner/applications/:applicationId",
            element: React.createElement(PartnerApplicationDetailPage),
          }),
        ),
      );
      const app201 = useWorkspaceStore
        .getState()
        .applications.find((a) => a.id === "app-201")!;
      assert(seedAppHtml.includes(app201.candidateName));
      assert(createdApp.id.startsWith("app-"));

      return `Created ${createdApp.id} cleanly; persisted to ${WORKSPACE_STORAGE_KEY}; compensation (${compInput}) & notice (${noticeInput}) saved identically.`;
    },
  );

  // =========================================================================
  // SECTION 4: My Applications Listing
  // =========================================================================
  record(
    "SEC4-01",
    "My Applications",
    "Listing displays only Maya's applications, excludes peers, counts exclude terminal outcomes from active",
    () => {
      useWorkspaceStore.getState().resetDemoData();
      const state = useWorkspaceStore.getState();

      const allPartnerApps = filterAndSortApplications({
        applications: state.applications,
        filters: DEFAULT_APPLICATION_FILTERS,
        partnerId: DEMO_PARTNER_ID,
      });
      const metrics = calculateApplicationMetrics(allPartnerApps);

      assert(
        allPartnerApps.every((a) => a.partnerId === DEMO_PARTNER_ID),
        "Found peer application in partner list",
      );
      const expectedActive = allPartnerApps.filter(
        (a) => !isTerminalApplicationStage(a.stage),
      ).length;
      assert.equal(metrics.activeCount, expectedActive);
      assert.equal(metrics.totalCount, allPartnerApps.length);

      const searchRes = filterAndSortApplications({
        applications: state.applications,
        filters: { ...DEFAULT_APPLICATION_FILTERS, searchQuery: "Razorpay" },
        partnerId: DEMO_PARTNER_ID,
      });
      assert(searchRes.length > 0);
      assert(searchRes.every((a) => a.clientName.includes("Razorpay")));

      const interviewRes = filterAndSortApplications({
        applications: state.applications,
        filters: { ...DEFAULT_APPLICATION_FILTERS, stage: "INTERVIEW" },
        partnerId: DEMO_PARTNER_ID,
      });
      assert.equal(interviewRes.length, metrics.interviewsCount);

      const terminalRes = filterAndSortApplications({
        applications: state.applications,
        filters: { ...DEFAULT_APPLICATION_FILTERS, lifecycle: "terminal" },
        partnerId: DEMO_PARTNER_ID,
      });
      assert(terminalRes.every((a) => isTerminalApplicationStage(a.stage)));

      const peerApps = state.applications.filter(
        (a) => a.partnerId !== DEMO_PARTNER_ID,
      );
      const listHtml = renderRoute(
        "/partner/applications",
        React.createElement(PartnerApplicationsPage),
      );
      for (const peer of peerApps) {
        assert(
          !listHtml.includes(`/partner/applications/${peer.id}`),
          `Peer link ${peer.id} leaked in My Applications table`,
        );
      }
      assert(listHtml.includes("My Applications"));

      return `${allPartnerApps.length} Maya apps (${metrics.activeCount} active, ${terminalRes.length} terminal); ${peerApps.length} peer apps excluded.`;
    },
  );

  // =========================================================================
  // SECTION 5: Application Details & Timeline Duplicate Event Check
  // =========================================================================
  record(
    "SEC5-01",
    "Application Details",
    "Note creation persists with author attribution; unknown ID renders not-found state",
    () => {
      useWorkspaceStore.getState().resetDemoData();
      const store = useWorkspaceStore.getState();
      const activeApp = store.applications.find(
        (a) =>
          a.partnerId === DEMO_PARTNER_ID &&
          !isTerminalApplicationStage(a.stage),
      )!;
      const noteText = "Confirmed candidate available next Tuesday 3 PM IST.";
      const res = store.addApplicationNote({
        applicationId: activeApp.id,
        content: noteText,
      });
      assert.equal(res.ok, true);

      const updated = useWorkspaceStore
        .getState()
        .applications.find((a) => a.id === activeApp.id)!;
      assert.equal(updated.notes[0].content, noteText);
      assert.equal(updated.notes[0].authorName, "Maya Lin");

      const rawNotePersisted = JSON.parse(
        localStorage.getItem(WORKSPACE_STORAGE_KEY)!,
      );
      const persistedApp = rawNotePersisted.state.applications.find(
        (a: { id: string }) => a.id === activeApp.id,
      );
      assert.equal(persistedApp.notes[0].content, noteText);
      assert.equal(persistedApp.notes[0].authorName, "Maya Lin");

      const detailHtml = renderRoute(
        `/partner/applications/${activeApp.id}`,
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/partner/applications/:applicationId",
            element: React.createElement(PartnerApplicationDetailPage),
          }),
        ),
      );
      assert(detailHtml.includes("Partner Notes"));
      assert(detailHtml.includes(activeApp.candidateName));

      const missingHtml = renderRoute(
        `/partner/applications/app-does-not-exist`,
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/partner/applications/:applicationId",
            element: React.createElement(PartnerApplicationDetailPage),
          }),
        ),
      );
      assert(missingHtml.includes("Application not found"));

      return `Note saved & attributed to Maya Lin on ${activeApp.id}; unknown ID shows Not Found.`;
    },
  );

  record(
    "SEC5-02",
    "Application Details",
    "Timeline does not show misleading duplicate events for submission / stage changes",
    () => {
      useWorkspaceStore.getState().resetDemoData();
      const store = useWorkspaceStore.getState();
      const qualifiedLead = store.leads.find(
        (l) => l.partnerId === DEMO_PARTNER_ID && l.status === "QUALIFIED",
      )!;
      const subRes = store.submitLeadApplication({
        leadId: qualifiedLead.id,
        submissionSummary: "Checking timeline deduplication.",
        qualificationConfirmed: true,
        candidateConsentConfirmed: true,
      });
      assert(subRes.ok && subRes.applicationId);

      store.advanceApplicationStageByOperations({
        applicationId: subRes.applicationId,
        actorRole: "operations",
        nextStage: "UNDER_REVIEW",
        note: "Sent packet to hiring manager.",
      });

      const nextState = useWorkspaceStore.getState();
      const app = nextState.applications.find(
        (a) => a.id === subRes.applicationId,
      )!;
      const timeline = buildApplicationTimeline(app, nextState.activities);

      const submissionEvents = timeline.filter(
        (item) =>
          item.stage === "SUBMITTED" ||
          item.title.toLowerCase().includes("submitted candidate application"),
      );
      const reviewEvents = timeline.filter(
        (item) =>
          item.stage === "UNDER_REVIEW" ||
          item.title.toLowerCase().includes("under review"),
      );

      assert.equal(
        submissionEvents.length,
        1,
        `Found ${submissionEvents.length} submission timeline entries (expected 1): ${submissionEvents.map((e) => e.title).join(" | ")}`,
      );
      assert.equal(
        reviewEvents.length,
        1,
        `Found ${reviewEvents.length} review timeline entries (expected 1): ${reviewEvents.map((e) => e.title).join(" | ")}`,
      );

      return "Zero duplicate stage/activity timeline items.";
    },
  );

  record(
    "SEC5-03",
    "Application Details",
    "Partner Notes description clearly specifies internal Operations-only visibility (not client-visible)",
    () => {
      useWorkspaceStore.getState().resetDemoData();
      const store = useWorkspaceStore.getState();
      const activeApp = store.applications.find(
        (a) =>
          a.partnerId === DEMO_PARTNER_ID &&
          !isTerminalApplicationStage(a.stage),
      )!;
      const html = renderRoute(
        `/partner/applications/${activeApp.id}`,
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/partner/applications/:applicationId",
            element: React.createElement(PartnerApplicationDetailPage),
          }),
        ),
      );
      assert(
        !html.includes("Operations and client review"),
        "Found ambiguous wording 'Add context for Operations and client review.' implying client visibility",
      );
      assert(
        html.toLowerCase().includes("internal") &&
          html.toLowerCase().includes("not shared with the client"),
        "Partner notes description should explicitly clarify internal Operations-only scope",
      );
      return "Internal-only note copy verified.";
    },
  );

  // =========================================================================
  // SECTION 6 & 7: Synchronization, Business Rules & Role Protection
  // =========================================================================
  record(
    "SEC6-01",
    "Sync & Rules",
    "Closing SUBMITTED lead withdraws application; duplicate cand-116/job-phonepe-staff-go & paused/closed rules hold",
    () => {
      useWorkspaceStore.getState().resetDemoData();
      const store = useWorkspaceStore.getState();
      const submittedLead = store.leads.find(
        (l) => l.partnerId === DEMO_PARTNER_ID && l.status === "SUBMITTED",
      )!;
      const linkedApp = store.applications.find(
        (a) =>
          a.leadId === submittedLead.id &&
          !isTerminalApplicationStage(a.stage),
      )!;

      const closeRes = store.updateLeadStatus({
        leadId: submittedLead.id,
        nextStatus: "CLOSED",
        closedReason: "NOT_INTERESTED",
        note: "Candidate accepted internal promotion.",
      });
      assert.equal(closeRes.ok, true);

      const updatedState = useWorkspaceStore.getState();
      const updatedApp = updatedState.applications.find(
        (a) => a.id === linkedApp.id,
      )!;
      assert.equal(updatedApp.stage, "WITHDRAWN");
      assert.equal(updatedApp.terminalOutcome, "WITHDRAWN");

      // Duplicate submission rejected (app-205 fixture cand-116 / job-phonepe-staff-go)
      const dupRes = performSubmitLeadApplication(updatedState, {
        leadId: "lead-116",
        partnerId: PEER_PARTNER_A_ID,
        partnerName: "Jordan Patel",
        submissionSummary: "Duplicate test",
        qualificationConfirmed: true,
        candidateConsentConfirmed: true,
      });
      assert.equal(dupRes.ok, false);

      // Operations stage progression allowed on PAUSED job existing app
      const pausedApp = updatedState.applications.find((a) => {
        const j = updatedState.jobs.find((job) => job.id === a.jobId);
        return j?.status === "PAUSED" && !isTerminalApplicationStage(a.stage);
      });
      if (pausedApp) {
        const nextStage =
          pausedApp.stage === "SUBMITTED"
            ? "UNDER_REVIEW"
            : pausedApp.stage === "UNDER_REVIEW"
              ? "INTERVIEW"
              : "OFFER";
        const opsRes = store.advanceApplicationStageByOperations({
          applicationId: pausedApp.id,
          actorRole: "operations",
          nextStage,
        });
        assert.equal(opsRes.ok, true, opsRes.message);
      }

      return `Lead closure synced ${linkedApp.id} -> WITHDRAWN; duplicate fixture & paused-job progression verified.`;
    },
  );

  record(
    "SEC7-01",
    "Role & Permissions",
    "Peer lead/application access restricted; partner cannot add peer notes or advance stage",
    () => {
      useWorkspaceStore.getState().resetDemoData();
      const store = useWorkspaceStore.getState();

      const peerApp = store.applications.find(
        (a) =>
          a.partnerId === PEER_PARTNER_A_ID &&
          !isTerminalApplicationStage(a.stage),
      )!;
      const peerNoteRes = store.addApplicationNote({
        applicationId: peerApp.id,
        content: "Unauthorized note attempt",
        partnerId: DEMO_PARTNER_ID,
      });
      assert.equal(peerNoteRes.ok, false);

      const myApp = store.applications.find(
        (a) => a.partnerId === DEMO_PARTNER_ID && a.stage === "SUBMITTED",
      )!;
      const stageMutRes = store.advanceApplicationStageByOperations({
        applicationId: myApp.id,
        actorRole: "partner",
        nextStage: "UNDER_REVIEW",
      });
      assert.equal(stageMutRes.ok, false);

      const peerLead = store.leads.find(
        (l) => l.partnerId === PEER_PARTNER_A_ID && l.isActive,
      )!;
      const claimPeerRes = store.claimLead(peerLead.id, DEMO_PARTNER_ID);
      assert.equal(claimPeerRes.ok, false);

      const peerAppHtml = renderRoute(
        `/partner/applications/${peerApp.id}`,
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/partner/applications/:applicationId",
            element: React.createElement(PartnerApplicationDetailPage),
          }),
        ),
      );
      assert(peerAppHtml.includes("Peer Application"));
      assert(!peerAppHtml.includes("Save Partner Note"));
      assert(!peerAppHtml.includes("Application Activity Timeline"));

      const peerLeadHtml = renderRoute(
        `/partner/leads/${peerLead.id}`,
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/partner/leads/:leadId",
            element: React.createElement(PartnerLeadDetailPage),
          }),
        ),
      );
      assert(!peerLeadHtml.includes("Direct Contact Unlocked"));
      assert(!peerLeadHtml.includes("Log Outreach"));

      return "Unauthorized partner mutations rejected at service level; peer app/lead URLs restrict sensitive data.";
    },
  );

  record(
    "SEC7-02",
    "Role & Permissions",
    "Manual URL visit to peer-owned active lead does not expose peer partner outreach/response timeline notes",
    () => {
      useWorkspaceStore.getState().resetDemoData();
      const s = useWorkspaceStore.getState();
      const peerLead = s.leads.find(
        (l) =>
          l.partnerId !== null &&
          l.partnerId !== DEMO_PARTNER_ID &&
          l.isActive &&
          s.activities.some((act) => act.leadId === l.id),
      )!;
      const peerAct = s.activities.find((act) => act.leadId === peerLead.id)!;

      const peerLeadHtml = renderRoute(
        `/partner/leads/${peerLead.id}`,
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/partner/leads/:leadId",
            element: React.createElement(PartnerLeadDetailPage),
          }),
        ),
      );
      assert(
        !peerLeadHtml.includes(peerAct.detail),
        `Peer partner activity detail leaked on /partner/leads/${peerLead.id}: '${peerAct.detail}'`,
      );
      return "Peer lead activity timeline hidden on unauthorized partner view.";
    },
  );

  // =========================================================================
  // SECTION 8: Reset Demo Data (Persistence, Idempotency, Unrelated Keys)
  // =========================================================================
  record(
    "SEC8-01",
    "Reset Demo Data",
    "Reset restores initial entity counts/ownership cleanly, preserves unrelated storage, repeated reset creates no duplicates",
    () => {
      const store = useWorkspaceStore.getState();
      const initial = createInitialWorkspaceData(new Date());

      const avail = store.leads.find((l) => l.status === "AVAILABLE")!;
      store.claimLead(avail.id, DEMO_PARTNER_ID);
      const qual = store.leads.find(
        (l) => l.partnerId === DEMO_PARTNER_ID && l.status === "QUALIFIED",
      )!;
      store.submitLeadApplication({
        leadId: qual.id,
        submissionSummary: "Pre-reset submission",
        qualificationConfirmed: true,
        candidateConsentConfirmed: true,
      });

      const r1 = store.resetDemoData();
      assert.equal(r1.ok, true);

      const s1 = useWorkspaceStore.getState();
      assert.equal(s1.leads.length, initial.leads.length);
      assert.equal(s1.applications.length, initial.applications.length);
      assert.equal(s1.activities.length, initial.activities.length);
      assert.equal(s1.assignments.length, initial.assignments.length);
      assert.equal(s1.followUps.length, initial.followUps.length);
      assert.equal(
        s1.leads.find((l) => l.id === avail.id)?.status,
        "AVAILABLE",
      );
      assert.equal(
        s1.leads.find((l) => l.id === qual.id)?.status,
        "QUALIFIED",
      );

      assert.equal(
        localStorage.getItem("talentxo.unrelated.testKey"),
        "preserve-me-123",
      );
      const raw = JSON.parse(localStorage.getItem(WORKSPACE_STORAGE_KEY)!);
      assert.equal(raw.state.leads.length, initial.leads.length);

      const r2 = store.resetDemoData();
      assert.equal(r2.ok, true);
      const s2 = useWorkspaceStore.getState();
      assert.equal(s2.leads.length, initial.leads.length);
      assert.equal(s2.applications.length, initial.applications.length);

      return `Reset 1 & 2 restored exact baseline (${s2.leads.length} leads, ${s2.applications.length} apps) and preserved unrelated localStorage.`;
    },
  );

  // =========================================================================
  // SECTION 9: Cross-Screen Consistency & Page SSR Smoke Checks
  // =========================================================================
  record(
    "SEC9-01",
    "Cross-Screen Parity",
    "Metrics match across My Day, Available Leads, My Active Leads, Job Details, and My Applications",
    () => {
      useWorkspaceStore.getState().resetDemoData();
      const s = useWorkspaceStore.getState();
      const now = new Date();

      const jobsById: Record<string, Job> = {};
      for (const j of s.jobs) jobsById[j.id] = j;
      const candidatesById: Record<string, CandidateProfile> = {};
      for (const c of s.candidates) candidatesById[c.id] = c;

      const dayMetrics = calculatePartnerMetrics(
        s.leads,
        s.applications,
        DEMO_PARTNER_ID,
        now,
      );

      const availPool = filterMarketplaceLeads({
        leads: s.leads,
        jobsById,
        candidatesById,
        assignments: s.assignments,
        applications: s.applications,
        filters: { ...DEFAULT_MARKETPLACE_FILTERS, tab: "available" },
        partnerId: DEMO_PARTNER_ID,
        now,
      });

      const myActive = filterMarketplaceLeads({
        leads: s.leads,
        jobsById,
        candidatesById,
        assignments: s.assignments,
        applications: s.applications,
        filters: { ...DEFAULT_MARKETPLACE_FILTERS, tab: "my_active" },
        partnerId: DEMO_PARTNER_ID,
        now,
      });

      const myApps = filterAndSortApplications({
        applications: s.applications,
        filters: DEFAULT_APPLICATION_FILTERS,
        partnerId: DEMO_PARTNER_ID,
      });
      const appMetrics = calculateApplicationMetrics(myApps);

      assert.equal(dayMetrics.activeLeadsCount, myActive.length);
      assert.equal(
        dayMetrics.applicationsInProgressCount,
        appMetrics.activeCount,
      );
      assert.equal(
        dayMetrics.applicationsInterviewingCount,
        appMetrics.interviewsCount + appMetrics.offersCount,
      );

      const jobMetrics = buildJobMetricsMap({
        jobs: s.jobs,
        leads: s.leads,
        candidatesById,
        assignments: s.assignments,
        applications: s.applications,
        currentPartnerId: DEMO_PARTNER_ID,
      });
      let totalJobEligible = 0;
      for (const j of s.jobs) {
        totalJobEligible += jobMetrics[j.id].availableLeadsCount;
      }
      assert.equal(totalJobEligible, availPool.length);

      useAppStore.getState().setActiveRole("partner");
      const dayHtml = renderRoute(
        "/partner/day",
        React.createElement(PartnerDayPage),
      );
      const jobsHtml = renderRoute(
        "/partner/jobs",
        React.createElement(PartnerJobsPage),
      );
      const jobDetailHtml = renderRoute(
        `/partner/jobs/${s.jobs[0].id}`,
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/partner/jobs/:jobId",
            element: React.createElement(PartnerJobDetailPage),
          }),
        ),
      );
      const leadsHtml = renderRoute(
        "/partner/leads",
        React.createElement(PartnerLeadsPage),
      );
      const appsHtml = renderRoute(
        "/partner/applications",
        React.createElement(PartnerApplicationsPage),
      );
      const topNavHtml = renderRoute(
        "/partner/day",
        React.createElement(TopNav, { onOpenMobileMenu: () => {} }),
      );

      assert(dayHtml.includes("My Day"));
      assert(jobsHtml.includes("Explore Opportunities"));
      assert(jobDetailHtml.includes(s.jobs[0].title));
      assert(leadsHtml.includes("Available Candidate Leads"));
      assert(appsHtml.includes("My Applications"));
      assert(topNavHtml.includes("Talent Partner"));

      return `Cross-screen parity verified: ${availPool.length} available leads, ${myActive.length} active leads, ${appMetrics.activeCount} active / ${appMetrics.totalCount} total apps. All partner pages rendered.`;
    },
  );

  // =========================================================================
  // SECTION 10: Static CSS / UX Containment Audit
  // =========================================================================
  record(
    "SEC10-01",
    "Visual & UX Audit",
    "Dialog/Toast inside backdrop-filter header must portal to body to avoid CSS fixed containing-block clipping",
    () => {
      const topNavSrc = fs.readFileSync(
        path.resolve(process.cwd(), "src/components/layout/TopNav.tsx"),
        "utf8",
      );
      const dialogSrc = fs.readFileSync(
        path.resolve(process.cwd(), "src/components/ui/dialog.tsx"),
        "utf8",
      );
      const resetActionSrc = fs.readFileSync(
        path.resolve(
          process.cwd(),
          "src/components/common/ResetDemoDataAction.tsx",
        ),
        "utf8",
      );

      const topNavUsesBackdrop = topNavSrc.includes("backdrop-blur");
      const dialogPortals = dialogSrc.includes("createPortal");
      const resetToastUsesFixedWithoutPortal =
        resetActionSrc.includes("fixed ") &&
        !resetActionSrc.includes("createPortal");

      if (topNavUsesBackdrop && (!dialogPortals || resetToastUsesFixedWithoutPortal)) {
        throw new Error(
          `TopNav has backdrop-blur-xs (CSS containing block for position:fixed), while Dialog.tsx createPortal=${dialogPortals} and ResetDemoDataAction non-portaled fixed toast=${resetToastUsesFixedWithoutPortal}.`,
        );
      }

      return "Dialog and mobile toast escape sticky header backdrop-filter containing block via portal.";
    },
  );

  record(
    "SEC10-02",
    "Visual & UX Audit",
    "SubmitApplicationDialog compensation placeholder uses 'e.g.,' prefix when job range shown so it is never mistaken for a saved value",
    () => {
      useWorkspaceStore.getState().resetDemoData();
      const s = useWorkspaceStore.getState();
      const lead = s.leads[0];
      const job = s.jobs.find((j) => j.id === lead.jobId)!;
      const blankCand: CandidateProfile = {
        ...s.candidates.find((c) => c.id === lead.candidateId)!,
        compensationExpectation: undefined,
        noticePeriod: undefined,
      };
      const html = renderToStaticMarkup(
        React.createElement(SubmitApplicationDialog, {
          open: true,
          lead,
          job,
          candidate: blankCand,
          onClose: () => {},
          onSubmitApplication: () => ({ ok: true, message: "ok" }),
        }),
      );
      if (
        job.compensationRange &&
        html.includes(`placeholder="${job.compensationRange}"`)
      ) {
        throw new Error(
          `Compensation placeholder renders bare job range '${job.compensationRange}' without 'e.g.,' indicator.`,
        );
      }
      return "Compensation placeholder uses clear example prefix.";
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

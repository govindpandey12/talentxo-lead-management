import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { HighlightText } from "@/components/common/HighlightText";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopNav } from "@/components/layout/TopNav";
import {
  createInitialWorkspaceData,
  DEMO_PARTNER_ID,
  PEER_PARTNER_A_ID,
} from "@/data/mockWorkspace";
import { OperationsRouteGuard } from "@/features/operations/components/OperationsRouteGuard";
import { PartnerRouteGuard } from "@/features/partner/components/PartnerRouteGuard";
import {
  buildContextualLink,
  resolveContextualNavigation,
  resolveSafeBackDestination,
  stripReturnToParam,
} from "@/lib/routeContext";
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
import { getPageMetaByPathname } from "@/services/roleService";
import {
  calculateApplicationMetrics,
  DEFAULT_APPLICATION_FILTERS,
  filterAndSortApplications,
  isTerminalApplicationStage,
  performSubmitLeadApplication,
} from "@/services/applicationService";
import {
  calculatePartnerMetrics,
  DEFAULT_MARKETPLACE_FILTERS,
  filterMarketplaceLeads,
} from "@/services/leadService";
import {
  isLeadActivelyAssignedToPartner,
  performClaimLead,
} from "@/services/leadWorkflowService";
import {
  buildOpsAttentionQueue,
  buildOpsJobMetricsMap,
  buildPartnerWorkloadSummaries,
  calculateOpsOverviewMetrics,
  DEFAULT_OPS_AUDIT_FILTERS,
  DEFAULT_OPS_LEAD_FILTERS,
  filterAndSortOpsAuditEvents,
  filterAndSortOpsLeads,
  getAssignmentSlaMeta,
} from "@/services/opsService";
import { useAppStore } from "@/store/useAppStore";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { CandidateProfile, Job } from "@/types";

interface ScenarioResult {
  id: string;
  name: string;
  status: "PASS" | "FAIL";
  detail: string;
}

const results: ScenarioResult[] = [];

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

export async function runStage6QA() {
  useWorkspaceStore.getState().resetDemoData();

  // 1. Operations dashboard metrics & consistency
  check("S6-01", "Operations dashboard metrics match derived workspace counts", () => {
    const s = useWorkspaceStore.getState();
    const now = new Date();
    const m = calculateOpsOverviewMetrics(s, now);
    const appM = calculateApplicationMetrics(s.applications);
    const jobMetrics = buildOpsJobMetricsMap(s);
    const sumAvailFromJobs = Object.values(jobMetrics).reduce(
      (sum, j) => sum + j.availableLeadsCount,
      0,
    );

    assert.equal(m.totalCandidates, s.candidates.length);
    assert.equal(m.totalLeads, s.leads.length);
    assert.equal(m.availableLeads, sumAvailFromJobs);
    assert.equal(m.availableLeads, 19);
    assert.equal(
      m.storedActiveAssignments,
      m.withinWindowActiveAssignments + m.timestampExpiredActiveAssignments,
    );
    assert.equal(m.activeApplications, appM.activeCount);
    assert.equal(m.applicationsInInterview, appM.interviewsCount);
    assert.equal(m.offers, appM.offersCount);
    assert.equal(m.hiredApplications, appM.hiredCount);
    const q = buildOpsAttentionQueue(s, now);
    assert(q.length > 0, "Expected populated operational attention queue");

    return `Metrics consistent: ${m.availableLeads} available, ${m.assignedLeads} assigned, ${m.storedActiveAssignments} stored ACTIVE (${m.withinWindowActiveAssignments} within 7d, ${m.timestampExpiredActiveAssignments} past expiry), ${m.activeApplications} active apps.`;
  });

  // 2 & 3. Lead inventory filtering and sorting
  check("S6-02", "Lead inventory filtering & sorting work across all partners", () => {
    const s = useWorkspaceStore.getState();
    const candsById: Record<string, CandidateProfile> = Object.fromEntries(
      s.candidates.map((c) => [c.id, c]),
    );

    const unassigned = filterAndSortOpsLeads({
      leads: s.leads,
      assignments: s.assignments,
      candidatesById: candsById,
      filters: { ...DEFAULT_OPS_LEAD_FILTERS, partnerId: "unassigned" },
    });
    assert(unassigned.length > 0 && unassigned.every((l) => l.partnerId === null));

    const overdue = filterAndSortOpsLeads({
      leads: s.leads,
      assignments: s.assignments,
      candidatesById: candsById,
      filters: { ...DEFAULT_OPS_LEAD_FILTERS, overdueOnly: true },
    });
    assert(overdue.length > 0, "Expected overdue leads in seed dataset");

    const oldest = filterAndSortOpsLeads({
      leads: s.leads,
      assignments: s.assignments,
      candidatesById: candsById,
      filters: { ...DEFAULT_OPS_LEAD_FILTERS, sortBy: "oldest_created" },
    });
    const newest = filterAndSortOpsLeads({
      leads: s.leads,
      assignments: s.assignments,
      candidatesById: candsById,
      filters: { ...DEFAULT_OPS_LEAD_FILTERS, sortBy: "newest_created" },
    });
    assert.equal(oldest.length, s.leads.length);
    assert.equal(newest.length, s.leads.length);
    assert.notEqual(oldest[0].id, newest[0].id);

    return `Unassigned filter=${unassigned.length}, Overdue filter=${overdue.length}, oldest[0]=${oldest[0].id}, newest[0]=${newest[0].id}.`;
  });

  // 4, 5, 6, 7. Assignment, Reassignment preserving status & SLA rules, No duplicate active owners, History preserved
  check(
    "S6-03",
    "Manual assign & reassign preserve lead status, SLA rules, follow-up history, and single-owner invariant",
    () => {
      useWorkspaceStore.getState().resetDemoData();
      const s0 = useWorkspaceStore.getState();
      const m0 = calculateOpsOverviewMetrics(s0);

      // Pick a globally eligible AVAILABLE lead and assign to Maya
      const jobMap: Record<string, Job> = Object.fromEntries(
        s0.jobs.map((j) => [j.id, j]),
      );
      const availLead = s0.leads.find(
        (l) =>
          l.status === "AVAILABLE" &&
          l.partnerId === null &&
          jobMap[l.jobId]?.status === "OPEN",
      )!;
      assert(availLead);

      const assignRes = s0.assignLeadByOperations({
        leadId: availLead.id,
        targetPartnerId: DEMO_PARTNER_ID,
        actorRole: "operations",
        reasonNote: "Routing high-fit profile to Maya",
      });
      assert.equal(assignRes.ok, true, assignRes.message);

      const s1 = useWorkspaceStore.getState();
      const assignedLead = s1.leads.find((l) => l.id === availLead.id)!;
      assert.equal(assignedLead.partnerId, DEMO_PARTNER_ID);
      assert.equal(assignedLead.status, "CLAIMED");
      assert.equal(
        calculateOpsOverviewMetrics(s1).availableLeads,
        m0.availableLeads - 1,
      );
      assert(
        isLeadActivelyAssignedToPartner({
          lead: assignedLead,
          assignments: s1.assignments,
          partnerId: DEMO_PARTNER_ID,
        }),
      );

      // Pick a QUALIFIED lead with meaningful activity & follow-up (e.g., Maya's QUALIFIED lead) and test Reassign
      const qualifiedLead = s1.leads.find(
        (l) =>
          l.partnerId === DEMO_PARTNER_ID &&
          l.status === "QUALIFIED" &&
          l.firstMeaningfulActivityAt !== null,
      )!;
      assert(qualifiedLead, "Expected Maya QUALIFIED lead with meaningful activity");

      // Missing reason blocked
      const badReassign = s1.reassignLeadByOperations({
        leadId: qualifiedLead.id,
        targetPartnerId: PEER_PARTNER_A_ID,
        reason: "   ",
        actorRole: "operations",
      });
      assert.equal(badReassign.ok, false);

      const prevMeaningfulAt = qualifiedLead.firstMeaningfulActivityAt;
      const reassignRes = s1.reassignLeadByOperations({
        leadId: qualifiedLead.id,
        targetPartnerId: PEER_PARTNER_A_ID,
        reason: "Balancing capacity ahead of client panel",
        actorRole: "operations",
      });
      assert.equal(reassignRes.ok, true, reassignRes.message);

      const s2 = useWorkspaceStore.getState();
      const updatedQual = s2.leads.find((l) => l.id === qualifiedLead.id)!;
      assert.equal(updatedQual.partnerId, PEER_PARTNER_A_ID);
      // Clarification #1: status MUST remain QUALIFIED (not reset to CLAIMED!)
      assert.equal(updatedQual.status, "QUALIFIED");
      // Prior meaningful activity MUST be carried forward
      assert.equal(updatedQual.firstMeaningfulActivityAt, prevMeaningfulAt);

      // Exactly 1 ACTIVE assignment & prior assignment REVOKED with history intact
      const leadAsgs = s2.assignments.filter(
        (a) => a.leadId === qualifiedLead.id,
      );
      const activeAsgs = leadAsgs.filter((a) => a.status === "ACTIVE");
      const revokedAsgs = leadAsgs.filter((a) => a.status === "REVOKED");
      assert.equal(activeAsgs.length, 1);
      assert.equal(activeAsgs[0].partnerId, PEER_PARTNER_A_ID);
      assert(revokedAsgs.length >= 1);
      assert.equal(
        revokedAsgs[revokedAsgs.length - 1].reasonNote,
        "Balancing capacity ahead of client panel",
      );

      // Reassigning a lead WITHOUT meaningful activity gives a fresh 24h SLA
      const noActivityLead = s2.leads.find(
        (l) =>
          l.partnerId !== null &&
          l.firstMeaningfulActivityAt === null &&
          l.status !== "SUBMITTED" &&
          l.status !== "CLOSED",
      )!;
      const targetForNoAct =
        noActivityLead.partnerId === DEMO_PARTNER_ID
          ? PEER_PARTNER_A_ID
          : DEMO_PARTNER_ID;
      const resNoAct = s2.reassignLeadByOperations({
        leadId: noActivityLead.id,
        targetPartnerId: targetForNoAct,
        reason: "24h SLA escalation reassignment",
        actorRole: "operations",
      });
      assert.equal(resNoAct.ok, true, resNoAct.message);
      const s3 = useWorkspaceStore.getState();
      const newAsgNoAct = s3.assignments.find(
        (a) => a.leadId === noActivityLead.id && a.status === "ACTIVE",
      )!;
      const diffHours =
        (new Date(newAsgNoAct.firstActivityDeadlineAt).getTime() -
          new Date(newAsgNoAct.assignedAt).getTime()) /
        (60 * 60 * 1000);
      assert.equal(Math.round(diffHours), 24);

      return `Assigned ${availLead.id}, preserved QUALIFIED status + prior activity on ${qualifiedLead.id}, granted fresh 24h SLA on ${noActivityLead.id}, zero duplicate active owners.`;
    },
  );

  // 8. 24h SLA overdue retains ownership (no automatic release)
  check("S6-04", "24h SLA overdue flags breach while retaining active ownership", () => {
    useWorkspaceStore.getState().resetDemoData();
    const s = useWorkspaceStore.getState();
    const now = new Date();
    const breachedAsg = s.assignments.find((a) => {
      const lead = s.leads.find((l) => l.id === a.leadId);
      return (
        a.status === "ACTIVE" &&
        getAssignmentSlaMeta(a, lead, now).isSlaBreached
      );
    });
    assert(breachedAsg, "Expected breached ACTIVE assignment");
    const lead = s.leads.find((l) => l.id === breachedAsg.leadId)!;
    assert.equal(lead.partnerId, breachedAsg.partnerId);
    assert.equal(lead.isActive, true);
    return `Assignment ${breachedAsg.id} flagged SLA breached while retaining ${breachedAsg.partnerId} ownership.`;
  });

  // 9, 10, 11, 12. Application progression, invalid transition rejection, terminal sync, Partner block
  check(
    "S6-05",
    "Ops application progression, invalid transition blocking, terminal handling & partner restrictions",
    () => {
      useWorkspaceStore.getState().resetDemoData();
      const s = useWorkspaceStore.getState();
      const submittedApp = s.applications.find((a) => a.stage === "SUBMITTED")!;

      // Partner cannot mutate stage
      const partnerAttempt = s.advanceApplicationStageByOperations({
        applicationId: submittedApp.id,
        nextStage: "UNDER_REVIEW",
        actorRole: "partner",
      });
      assert.equal(partnerAttempt.ok, false);

      // Invalid transition SUBMITTED -> OFFER rejected
      const invalidJump = s.advanceApplicationStageByOperations({
        applicationId: submittedApp.id,
        nextStage: "OFFER",
        actorRole: "operations",
      });
      assert.equal(invalidJump.ok, false);

      // Valid chain to HIRED
      assert.equal(
        s.advanceApplicationStageByOperations({
          applicationId: submittedApp.id,
          nextStage: "UNDER_REVIEW",
          actorRole: "operations",
          note: "Shortlisted",
        }).ok,
        true,
      );
      assert.equal(
        s.advanceApplicationStageByOperations({
          applicationId: submittedApp.id,
          nextStage: "INTERVIEW",
          actorRole: "operations",
          note: "Tech panel",
        }).ok,
        true,
      );
      assert.equal(
        s.advanceApplicationStageByOperations({
          applicationId: submittedApp.id,
          nextStage: "OFFER",
          actorRole: "operations",
          note: "Offer sent",
        }).ok,
        true,
      );
      assert.equal(
        s.advanceApplicationStageByOperations({
          applicationId: submittedApp.id,
          nextStage: "HIRED",
          actorRole: "operations",
          note: "Offer accepted",
        }).ok,
        true,
      );

      // Ops note recorded
      assert.equal(
        s.addOperationsApplicationNote({
          applicationId: submittedApp.id,
          content: "Joining confirmed for next month.",
          actorRole: "operations",
        }).ok,
        true,
      );

      const sAfter = useWorkspaceStore.getState();
      const updatedApp = sAfter.applications.find(
        (a) => a.id === submittedApp.id,
      )!;
      assert.equal(updatedApp.stage, "HIRED");
      assert.equal(updatedApp.terminalOutcome, "HIRED");
      assert.equal(isTerminalApplicationStage(updatedApp.stage), true);
      const syncedLead = sAfter.leads.find((l) => l.id === updatedApp.leadId)!;
      assert.equal(syncedLead.status, "CLOSED");

      return `Progressed ${submittedApp.id} to HIRED cleanly, blocked partner & invalid jump, added Ops note.`;
    },
  );

  // 13, 14, 15. Job pause, job close, existing app progression on CLOSED/PAUSED jobs, & Job reopening rule
  check(
    "S6-06",
    "Job pause/close/reopen rules preserve historical apps & keep JOB_CLOSED leads closed",
    () => {
      useWorkspaceStore.getState().resetDemoData();
      const s0 = useWorkspaceStore.getState();

      // Pause an OPEN job
      const openJob = s0.jobs.find((j) =>
        s0.leads.some((l) => l.jobId === j.id && l.status === "AVAILABLE"),
      )!;
      const pauseRes = s0.changeJobStatusByOperations({
        jobId: openJob.id,
        nextStatus: "PAUSED",
        reason: "Client hiring panel away",
        actorRole: "operations",
      });
      assert.equal(pauseRes.ok, true, pauseRes.message);

      // Partner cannot claim lead on paused job
      const s1 = useWorkspaceStore.getState();
      const availOnPaused = s1.leads.find(
        (l) => l.jobId === openJob.id && l.status === "AVAILABLE",
      )!;
      const claimOnPaused = performClaimLead(s1, {
        leadId: availOnPaused.id,
        partnerId: DEMO_PARTNER_ID,
      });
      assert.equal(claimOnPaused.ok, false);

      // New submission on paused job blocked
      const qualLead = s1.leads.find(
        (l) => l.partnerId === DEMO_PARTNER_ID && l.status === "QUALIFIED",
      )!;
      assert.equal(
        s1.changeJobStatusByOperations({
          jobId: qualLead.jobId,
          nextStatus: "PAUSED",
          reason: "Hold submissions",
          actorRole: "operations",
        }).ok,
        true,
      );
      const subOnPaused = performSubmitLeadApplication(
        useWorkspaceStore.getState(),
        {
          leadId: qualLead.id,
          partnerId: DEMO_PARTNER_ID,
          partnerName: "Maya Lin",
          submissionSummary: "Paused check",
          qualificationConfirmed: true,
          candidateConsentConfirmed: true,
        },
      );
      assert.equal(subOnPaused.ok, false);

      // Close job with existing active application & verify Ops can STILL progress historical app (Clarification #3)
      const activeApp = s1.applications.find(
        (a) => a.stage === "SUBMITTED" || a.stage === "UNDER_REVIEW",
      )!;
      const appJobId = activeApp.jobId;
      if (s1.jobs.find((j) => j.id === appJobId)!.status !== "CLOSED") {
        assert.equal(
          useWorkspaceStore.getState().changeJobStatusByOperations({
            jobId: appJobId,
            nextStatus: "CLOSED",
            reason: "Headcount filled externally",
            actorRole: "operations",
          }).ok,
          true,
        );
      }
      const nextForClosedJob =
        activeApp.stage === "SUBMITTED" ? "UNDER_REVIEW" : "INTERVIEW";
      const progressOnClosed = useWorkspaceStore
        .getState()
        .advanceApplicationStageByOperations({
          applicationId: activeApp.id,
          nextStage: nextForClosedJob,
          actorRole: "operations",
          note: "Finalizing historical candidate",
        });
      assert.equal(progressOnClosed.ok, true, progressOnClosed.message);

      // Reopen CLOSED job containing JOB_CLOSED lead -> JOB_CLOSED lead MUST NOT auto-reopen (Clarification #2)
      const jobClosedLead = useWorkspaceStore
        .getState()
        .leads.find((l) => l.status === "CLOSED" && l.closedReason === "JOB_CLOSED")!;
      const closedJob = useWorkspaceStore
        .getState()
        .jobs.find((j) => j.id === jobClosedLead.jobId && j.status === "CLOSED");
      if (closedJob) {
        const reopenRes = useWorkspaceStore
          .getState()
          .changeJobStatusByOperations({
            jobId: closedJob.id,
            nextStatus: "OPEN",
            reason: "Client approved new budget slot",
            actorRole: "operations",
          });
        assert.equal(reopenRes.ok, true, reopenRes.message);
        const leadAfterReopen = useWorkspaceStore
          .getState()
          .leads.find((l) => l.id === jobClosedLead.id)!;
        assert.equal(leadAfterReopen.status, "CLOSED");
        assert.equal(leadAfterReopen.closedReason, "JOB_CLOSED");
      }

      return "Paused/closed blocks claims & submissions; existing apps progress on CLOSED jobs; reopening keeps JOB_CLOSED leads closed.";
    },
  );

  // 16 & 17. Partner blocked from /ops routes & Ops mutations, while Ops actions reflect in Partner screens
  check(
    "S6-07",
    "Role protection blocks Partner access to /ops* & mutations; Ops actions reflect on Partner dashboards",
    () => {
      useWorkspaceStore.getState().resetDemoData();
      useAppStore.getState().setActiveRole("partner");

      const blockedHtml = renderRoute(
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
      assert(blockedHtml.includes("Operations Access Restricted"));
      assert(!blockedHtml.includes("Operational Attention Queue"));

      // Unauthorized partner calls to Ops store actions must reject
      const s0 = useWorkspaceStore.getState();
      const openAvail = s0.leads.find((l) => l.status === "AVAILABLE")!;
      assert.equal(
        s0.assignLeadByOperations({
          leadId: openAvail.id,
          targetPartnerId: DEMO_PARTNER_ID,
          actorRole: "partner",
        }).ok,
        false,
      );
      assert.equal(
        s0.changeJobStatusByOperations({
          jobId: s0.jobs[0].id,
          nextStatus: "PAUSED",
          reason: "Unauthorized attempt",
          actorRole: "partner",
        }).ok,
        false,
      );

      // Now Ops assigns a lead to Maya -> verify Maya's My Day & My Active Leads increase immediately
      const beforePartnerMetrics = calculatePartnerMetrics(
        s0.leads,
        s0.applications,
        DEMO_PARTNER_ID,
      );
      const eligibleMayaLead = s0.leads.find(
        (l) =>
          l.status === "AVAILABLE" &&
          l.partnerId === null &&
          s0.jobs.find((j) => j.id === l.jobId)?.status === "OPEN",
      )!;
      assert.equal(
        s0.assignLeadByOperations({
          leadId: eligibleMayaLead.id,
          targetPartnerId: DEMO_PARTNER_ID,
          actorRole: "operations",
          reasonNote: "Test cross-role sync",
        }).ok,
        true,
      );
      const s1 = useWorkspaceStore.getState();
      const afterPartnerMetrics = calculatePartnerMetrics(
        s1.leads,
        s1.applications,
        DEMO_PARTNER_ID,
      );
      assert.equal(
        afterPartnerMetrics.activeLeadsCount,
        beforePartnerMetrics.activeLeadsCount + 1,
      );

      // Ops advances Maya's SUBMITTED app -> reflected in Maya's My Applications
      const mayaSubApp = s1.applications.find(
        (a) => a.partnerId === DEMO_PARTNER_ID && a.stage === "SUBMITTED",
      )!;
      assert.equal(
        s1.advanceApplicationStageByOperations({
          applicationId: mayaSubApp.id,
          nextStage: "UNDER_REVIEW",
          actorRole: "operations",
        }).ok,
        true,
      );
      assert.equal(
        s1.advanceApplicationStageByOperations({
          applicationId: mayaSubApp.id,
          nextStage: "INTERVIEW",
          actorRole: "operations",
        }).ok,
        true,
      );
      const s2 = useWorkspaceStore.getState();
      const mayaApps = filterAndSortApplications({
        applications: s2.applications,
        filters: DEFAULT_APPLICATION_FILTERS,
        partnerId: DEMO_PARTNER_ID,
      });
      assert.equal(
        mayaApps.find((a) => a.id === mayaSubApp.id)?.stage,
        "INTERVIEW",
      );

      return "Partner blocked from /ops & Ops mutations; Ops assignment & interview progression reflected immediately in Maya metrics.";
    },
  );

  // 18 & 19 & 20. Audit Trail, Reset Demo Data across both roles, & All 7 Ops Screens SSR render
  check(
    "S6-08",
    "Audit trail logs actor/prev/new/reason; Reset restores baseline; all 7 Ops pages render cleanly",
    () => {
      const sMutated = useWorkspaceStore.getState();
      const auditOpsEvents = filterAndSortOpsAuditEvents({
        activities: sMutated.activities,
        filters: { ...DEFAULT_OPS_AUDIT_FILTERS, actorRole: "operations" },
      });
      assert(auditOpsEvents.some((e) => e.type === "lead_assigned" && e.newValue));

      // Reset Demo Data
      const initial = createInitialWorkspaceData(new Date());
      assert.equal(sMutated.resetDemoData().ok, true);
      const sRestored = useWorkspaceStore.getState();
      assert.equal(sRestored.leads.length, initial.leads.length);
      assert.equal(sRestored.applications.length, initial.applications.length);
      assert.equal(sRestored.activities.length, initial.activities.length);
      assert.equal(sRestored.assignments.length, initial.assignments.length);

      // Verify Partner Marketplace available pool still matches 19
      const partnerAvail = filterMarketplaceLeads({
        leads: sRestored.leads,
        jobsById: Object.fromEntries(sRestored.jobs.map((j) => [j.id, j])),
        candidatesById: Object.fromEntries(
          sRestored.candidates.map((c) => [c.id, c]),
        ),
        assignments: sRestored.assignments,
        applications: sRestored.applications,
        filters: { ...DEFAULT_MARKETPLACE_FILTERS, tab: "available" },
        partnerId: DEMO_PARTNER_ID,
      });
      assert.equal(partnerAvail.length, 19);

      // Partner workload summaries
      const workloads = buildPartnerWorkloadSummaries(sRestored);
      assert.equal(workloads.length, sRestored.partners.length);

      // Render all 7 Ops modules (+ detail routes) under operations role
      useAppStore.getState().setActiveRole("operations");
      const routesToRender: [string, React.ReactElement][] = [
        ["/ops", React.createElement(OperationsPage)],
        ["/ops/leads", React.createElement(OpsLeadsPage)],
        [
          `/ops/leads/${sRestored.leads[0].id}`,
          React.createElement(
            Routes,
            null,
            React.createElement(Route, {
              path: "/ops/leads/:leadId",
              element: React.createElement(OpsLeadDetailPage),
            }),
          ),
        ],
        ["/ops/assignments", React.createElement(OpsAssignmentsPage)],
        ["/ops/partners", React.createElement(OpsPartnersPage)],
        [
          `/ops/partners/${sRestored.partners[0].id}`,
          React.createElement(
            Routes,
            null,
            React.createElement(Route, {
              path: "/ops/partners/:partnerId",
              element: React.createElement(OpsPartnerDetailPage),
            }),
          ),
        ],
        ["/ops/applications", React.createElement(OpsApplicationsPage)],
        [
          `/ops/applications/${sRestored.applications[0].id}`,
          React.createElement(
            Routes,
            null,
            React.createElement(Route, {
              path: "/ops/applications/:applicationId",
              element: React.createElement(OpsApplicationDetailPage),
            }),
          ),
        ],
        ["/ops/jobs", React.createElement(OpsJobsPage)],
        [
          `/ops/jobs/${sRestored.jobs[0].id}`,
          React.createElement(
            Routes,
            null,
            React.createElement(Route, {
              path: "/ops/jobs/:jobId",
              element: React.createElement(OpsJobDetailPage),
            }),
          ),
        ],
        ["/ops/audit", React.createElement(OpsAuditPage)],
      ];

      for (const [entry, el] of routesToRender) {
        const html = renderRoute(entry, el);
        assert(html.length > 200, `Empty SSR render on ${entry}`);
      }

      // Reset role back to partner default cleanly
      useAppStore.getState().setActiveRole("partner");

      return `Audit verified, Reset restored (${sRestored.leads.length} leads), and all ${routesToRender.length} Operations views rendered without error.`;
    },
  );

  // 21. Search Result Highlighting
  check(
    "S6-09",
    "Search highlighting marks matching case-insensitive substrings only & renders in Ops views",
    () => {
      const noQueryHtml = renderToStaticMarkup(
        React.createElement(HighlightText, {
          text: "Aarav Mehta · Razorpay",
          query: "   ",
        }),
      );
      assert(!noQueryHtml.includes("<mark"));

      const matchHtml = renderToStaticMarkup(
        React.createElement(HighlightText, {
          text: "Staff Backend Engineer (Razorpay)",
          query: "razor",
        }),
      );
      assert(matchHtml.includes("<mark"));
      assert(matchHtml.includes(">Razor</mark>pay"));

      // Regex-special characters do not crash HighlightText
      const specialHtml = renderToStaticMarkup(
        React.createElement(HighlightText, {
          text: "C++ / Node.js (Lead)",
          query: "c++",
        }),
      );
      assert(specialHtml.includes(">C++</mark>"));

      // Render OpsLeadsPage with `?q=razor` and confirm `<mark` highlighting appears in table
      useAppStore.getState().setActiveRole("operations");
      const opsLeadsSearchHtml = renderRoute(
        "/ops/leads?q=razor",
        React.createElement(OpsLeadsPage),
      );
      assert(opsLeadsSearchHtml.includes("<mark"));

      useAppStore.getState().setActiveRole("partner");
      return "Case-insensitive substring highlighting & special-char safety verified across unit & Ops table SSR.";
    },
  );

  // 22. Navigation Architecture, Breadcrumbs, Safe Back Routing & Mutual Route Guards
  check(
    "S6-10",
    "Contextual safe back destinations, breadcrumbs, TopNav links & PartnerRouteGuard behave predictably",
    () => {
      // Cross-role or unsafe state rejected -> falls back to canonical section
      const crossRoleRejected = resolveSafeBackDestination({
        state: { backTo: "/partner/leads", backLabel: "Evil" },
        allowedRole: "operations",
        currentPathname: "/ops/leads/lead-101",
        fallbackTo: "/ops/leads",
        fallbackLabel: "Back to Lead Inventory",
      });
      assert.equal(crossRoleRejected.to, "/ops/leads");
      assert.equal(crossRoleRejected.label, "Back to Lead Inventory");

      // Valid same-role filtered origin preserved cleanly
      const filteredReturn = resolveSafeBackDestination({
        state: {
          backTo: "/ops/leads?status=CLAIMED",
          backLabel: "Back to Lead Inventory",
        },
        allowedRole: "operations",
        currentPathname: "/ops/leads/lead-101",
        fallbackTo: "/ops/leads",
        fallbackLabel: "Back to Lead Inventory",
      });
      assert.equal(filteredReturn.to, "/ops/leads?status=CLAIMED");

      // Breadcrumb meta checks
      const opsLeadMeta = getPageMetaByPathname("/ops/leads/lead-101");
      assert.equal(opsLeadMeta.sectionTo, "/ops");
      assert.equal(opsLeadMeta.parentTo, "/ops/leads");
      const partnerJobMeta = getPageMetaByPathname("/partner/jobs/job-101");
      assert.equal(partnerJobMeta.sectionTo, "/partner/day");
      assert.equal(partnerJobMeta.parentTo, "/partner/jobs");

      // Operations user visiting /partner/day is blocked by PartnerRouteGuard
      useAppStore.getState().setActiveRole("operations");
      const partnerBlockedHtml = renderRoute(
        "/partner/day",
        React.createElement(
          Routes,
          null,
          React.createElement(
            Route,
            {
              element: React.createElement(PartnerRouteGuard, {
                authOverride: true,
                roleOverride: "operations",
              }),
            },
            React.createElement(Route, {
              path: "/partner/day",
              element: React.createElement(PartnerDayPage),
            }),
          ),
        ),
      );
      assert(partnerBlockedHtml.includes("Talent Partner Workspace Inactive"));
      assert(partnerBlockedHtml.includes('href="/ops"'));

      // OpsLeadDetailPage renders breadcrumb + Assignment Monitor link
      const opsLeadDetailHtml = renderRoute(
        "/ops/leads/lead-101",
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/ops/leads/:leadId",
            element: React.createElement(OpsLeadDetailPage),
          }),
        ),
      );
      assert(opsLeadDetailHtml.includes('aria-label="Breadcrumb"'));
      assert(opsLeadDetailHtml.includes('href="/ops/assignments"'));
      // Verify Candidate Profile alignment uses break-all / min-w-0
      assert(opsLeadDetailHtml.includes("break-all"));

      useAppStore.getState().setActiveRole("partner");
      return "Breadcrumbs, safe contextual back routes, TopNav hierarchy, PartnerRouteGuard, and aligned lead profile verified.";
    },
  );

  // 23. Sidebar Profile Section & TopNav Breadcrumb Rendering
  check(
    "S6-11",
    "Fixed sidebar profile section renders avatar, name, role badge & settings action in expanded/collapsed Partner & Ops views",
    () => {
      // Partner expanded
      useAppStore.getState().setActiveRole("partner");
      useAppStore.getState().setSidebarCollapsed(false);
      const partnerSidebar = renderRoute(
        "/partner/day",
        React.createElement(Sidebar, {
          mobileOpen: false,
          onCloseMobile: () => {},
        }),
      );
      assert(partnerSidebar.includes("ML"));
      assert(partnerSidebar.includes("Maya Lin"));
      assert(partnerSidebar.includes("Talent Partner"));
      assert(partnerSidebar.includes("Open profile and workspace settings"));
      assert(partnerSidebar.includes("lg:h-screen"));

      // Operations collapsed
      const opsCollapsedSidebar = renderRoute(
        "/ops/leads",
        React.createElement(Sidebar, {
          mobileOpen: false,
          onCloseMobile: () => {},
          roleOverride: "operations",
          collapsedOverride: true,
        }),
      );
      assert(opsCollapsedSidebar.includes("AR"));
      assert(opsCollapsedSidebar.includes("Alex Rivera · Operations"));

      const topNavOpsHtml = renderRoute(
        "/ops/leads/lead-101",
        React.createElement(TopNav, { onOpenMobileMenu: () => {} }),
      );
      assert(topNavOpsHtml.includes('href="/ops"'));
      assert(topNavOpsHtml.includes('href="/ops/leads"'));

      // Restore defaults
      useAppStore.getState().setSidebarCollapsed(false);
      useAppStore.getState().setActiveRole("partner");

      return "Sidebar profile footer (expanded & collapsed) and clickable TopNav breadcrumbs verified across Partner & Operations.";
    },
  );

  // 24. Contextual Related-Record Navigation & Refresh Preservation (Lead -> Application, Job -> Lead, Partner -> Record)
  check(
    "S6-12",
    "Contextual navigation preserves exact originating record across Lead -> Application, Job -> Lead, Partner -> Record, and page refreshes",
    () => {
      const s = useWorkspaceStore.getState();
      const submittedApp =
        s.applications.find((a) => Boolean(a.leadId)) ?? s.applications[0];
      assert(submittedApp, "Expected seeded application with leadId");

      // 1. Lead Inventory -> Lead Detail -> Linked Application -> back to SAME Lead Detail
      const opsLeadHtml = renderRoute(
        `/ops/leads/${submittedApp.leadId}?returnTo=${encodeURIComponent("/ops/leads?status=SUBMITTED")}`,
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/ops/leads/:leadId",
            element: React.createElement(OpsLeadDetailPage),
          }),
        ),
      );
      const expectedAppHref = `/ops/applications/${submittedApp.id}?returnTo=${encodeURIComponent(`/ops/leads/${submittedApp.leadId}`)}`;
      assert(
        opsLeadHtml.includes(expectedAppHref.replace(/&/g, "&amp;")) ||
          opsLeadHtml.includes(expectedAppHref),
        `Expected OpsLeadDetailPage to include contextual application link ${expectedAppHref}`,
      );

      // Simulate arriving at Application Detail with state AND simulate browser refresh (query param only, no state)
      const appFromLeadResolved = resolveContextualNavigation({
        state: {
          backTo: `/ops/leads/${submittedApp.leadId}`,
          backLabel: `Back to Lead (${submittedApp.candidateName})`,
          backKind: "record",
          recordBreadcrumbLabel: submittedApp.candidateName,
          recordParentLabel: "Lead Inventory",
          recordParentTo: "/ops/leads",
        },
        search: `?returnTo=${encodeURIComponent(`/ops/leads/${submittedApp.leadId}`)}`,
        allowedRole: "operations",
        currentPathname: `/ops/applications/${submittedApp.id}`,
        canonicalParentTo: "/ops/applications",
        canonicalParentLabel: "Application Management",
        canonicalBackLabel: "Back to Applications",
        currentLabel: `${submittedApp.candidateName} (${submittedApp.jobTitle})`,
      });
      assert.equal(appFromLeadResolved.backTo, `/ops/leads/${submittedApp.leadId}`);
      assert.equal(appFromLeadResolved.isFromRelatedRecord, true);
      assert.equal(appFromLeadResolved.breadcrumbs[1].to, "/ops/leads");
      assert.equal(appFromLeadResolved.breadcrumbs[2].to, `/ops/leads/${submittedApp.leadId}`);

      const appAfterRefreshHtml = renderRoute(
        `/ops/applications/${submittedApp.id}?returnTo=${encodeURIComponent(`/ops/leads/${submittedApp.leadId}`)}`,
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/ops/applications/:applicationId",
            element: React.createElement(OpsApplicationDetailPage),
          }),
        ),
      );
      assert(appAfterRefreshHtml.includes(`href="/ops/leads/${submittedApp.leadId}"`));
      assert(appAfterRefreshHtml.includes(`Back to Lead (${submittedApp.leadId})`));

      // 2. Job Detail -> Lead Detail -> back to SAME Job Detail (on refresh)
      const jobLead = s.leads.find((l) => l.jobId === submittedApp.jobId) ?? s.leads[0];
      const opsJobHtml = renderRoute(
        `/ops/jobs/${jobLead.jobId}`,
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/ops/jobs/:jobId",
            element: React.createElement(OpsJobDetailPage),
          }),
        ),
      );
      assert(
        opsJobHtml.includes(
          `/ops/leads/${jobLead.id}?returnTo=${encodeURIComponent(`/ops/jobs/${jobLead.jobId}`)}`,
        ),
      );

      const leadFromJobAfterRefresh = renderRoute(
        `/ops/leads/${jobLead.id}?returnTo=${encodeURIComponent(`/ops/jobs/${jobLead.jobId}`)}`,
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/ops/leads/:leadId",
            element: React.createElement(OpsLeadDetailPage),
          }),
        ),
      );
      assert(leadFromJobAfterRefresh.includes(`href="/ops/jobs/${jobLead.jobId}"`));
      assert(leadFromJobAfterRefresh.includes(`Back to Job (${jobLead.jobId})`));

      // 3. Partner Detail -> Lead Detail / App Detail -> back to SAME Partner Detail
      const opsPartnerHtml = renderRoute(
        `/ops/partners/${DEMO_PARTNER_ID}`,
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/ops/partners/:partnerId",
            element: React.createElement(OpsPartnerDetailPage),
          }),
        ),
      );
      assert(
        opsPartnerHtml.includes(
          `?returnTo=${encodeURIComponent(`/ops/partners/${DEMO_PARTNER_ID}`)}`,
        ),
      );
      const appFromPartnerAfterRefresh = renderRoute(
        `/ops/applications/${submittedApp.id}?returnTo=${encodeURIComponent(`/ops/partners/${DEMO_PARTNER_ID}`)}`,
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/ops/applications/:applicationId",
            element: React.createElement(OpsApplicationDetailPage),
          }),
        ),
      );
      assert(
        appFromPartnerAfterRefresh.includes(`href="/ops/partners/${DEMO_PARTNER_ID}"`),
      );
      assert(appFromPartnerAfterRefresh.includes(`Back to Partner (${DEMO_PARTNER_ID})`));

      return "Contextual return routes survive multi-hop record navigation and page reloads across Lead, Application, Job, and Partner details.";
    },
  );

  // 25. Direct Detail URLs, Cross-Role Rejection, Loop Prevention & Sanitization
  check(
    "S6-13",
    "Direct URLs fall back cleanly, cross-role/external/self-loop returnTo values are rejected, and nested returnTo params are stripped",
    () => {
      // Direct URL open without state or query param
      const directAppHtml = renderRoute(
        "/ops/applications/app-201",
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/ops/applications/:applicationId",
            element: React.createElement(OpsApplicationDetailPage),
          }),
        ),
      );
      assert(directAppHtml.includes('href="/ops/applications"'));
      assert(directAppHtml.includes("Back to Applications"));

      // Cross-role returnTo rejected on Ops route
      const crossRoleOps = resolveContextualNavigation({
        state: { backTo: "/partner/leads/lead-101", backLabel: "Partner Lead" },
        search: "?returnTo=%2Fpartner%2Fday",
        allowedRole: "operations",
        currentPathname: "/ops/applications/app-201",
        canonicalParentTo: "/ops/applications",
        canonicalParentLabel: "Application Management",
        canonicalBackLabel: "Back to Applications",
        currentLabel: "Application",
      });
      assert.equal(crossRoleOps.backTo, "/ops/applications");
      assert.equal(crossRoleOps.isFromRelatedRecord, false);

      // Cross-role returnTo rejected on Partner route
      const crossRolePartner = resolveContextualNavigation({
        state: { backTo: "/ops/leads/lead-105", backLabel: "Ops Lead" },
        search: "?returnTo=%2Fops%2Fleads",
        allowedRole: "partner",
        currentPathname: "/partner/applications/app-201",
        canonicalParentTo: "/partner/applications",
        canonicalParentLabel: "My Applications",
        canonicalBackLabel: "Back to My Applications",
        currentLabel: "Application",
      });
      assert.equal(crossRolePartner.backTo, "/partner/applications");

      // External protocol & protocol-relative & self-loop & login rejections
      const externalRejected = resolveContextualNavigation({
        state: null,
        search: "?returnTo=https%3A%2F%2Fevil.example%2Fphish",
        allowedRole: "operations",
        currentPathname: "/ops/leads/lead-105",
        canonicalParentTo: "/ops/leads",
        canonicalParentLabel: "Lead Inventory",
        canonicalBackLabel: "Back to Lead Inventory",
        currentLabel: "Lead",
      });
      assert.equal(externalRejected.backTo, "/ops/leads");

      const selfLoopRejected = resolveContextualNavigation({
        state: { backTo: "/ops/leads/lead-105", backLabel: "Loop" },
        search: "?returnTo=%2Fops%2Fleads%2Flead-105",
        allowedRole: "operations",
        currentPathname: "/ops/leads/lead-105",
        canonicalParentTo: "/ops/leads",
        canonicalParentLabel: "Lead Inventory",
        canonicalBackLabel: "Back to Lead Inventory",
        currentLabel: "Lead",
      });
      assert.equal(selfLoopRejected.backTo, "/ops/leads");

      const loginLoopRejected = resolveContextualNavigation({
        state: { backTo: "/login", backLabel: "Login" },
        search: "?returnTo=%2Flogin",
        allowedRole: "partner",
        currentPathname: "/partner/jobs/job-101",
        canonicalParentTo: "/partner/jobs",
        canonicalParentLabel: "Explore Opportunities",
        canonicalBackLabel: "Back to Jobs",
        currentLabel: "Job",
      });
      assert.equal(loginLoopRejected.backTo, "/partner/jobs");

      // Strip nested returnTo prevents exponential URL growth
      assert.equal(
        stripReturnToParam("/ops/leads/lead-105?tab=timeline&returnTo=%2Fops%2Fleads"),
        "/ops/leads/lead-105?tab=timeline",
      );
      const built = buildContextualLink({
        destination: "/ops/applications/app-201",
        returnTo: "/ops/leads/lead-105?returnTo=%2Fops%2Fleads",
        returnLabel: "Back to Lead",
        allowedRole: "operations",
        backKind: "record",
      });
      assert.equal(
        built.to,
        "/ops/applications/app-201?returnTo=%2Fops%2Fleads%2Flead-105",
      );

      return "Direct URLs, cross-role/external/self/login rejections, and single-hop returnTo stripping passed.";
    },
  );

  // 26. List Context Preservation (Filters, Search, Sort, Pagination, Tabs) Across Ops & Partner Lists
  check(
    "S6-14",
    "Ops and Partner list pages sync filters/search/sort/tab/page to URL and restore context on detail return",
    () => {
      const s = useWorkspaceStore.getState();
      const claimedLead =
        s.leads.find((l) => l.status === "CLAIMED") ?? s.leads[0];
      const queryTerm = claimedLead.candidateName.split(" ")[0];
      const filteredOpsLeadsUrl = `/ops/leads?q=${queryTerm}&status=CLAIMED`;

      // Ops Lead Inventory preserves query & status in outgoing inspect link & restores on return
      const opsLeadsFilteredHtml = renderRoute(
        filteredOpsLeadsUrl,
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/ops/leads",
            element: React.createElement(OpsLeadsPage),
          }),
        ),
      );
      const encodedOpsLeadsReturn = encodeURIComponent(filteredOpsLeadsUrl);
      assert(
        opsLeadsFilteredHtml.includes(encodedOpsLeadsReturn),
        "OpsLeadsPage should embed filtered list URL in outgoing Inspect/Partner links",
      );

      // Pagination (?page=2) also preserved across outgoing Inspect links
      const opsLeadsPage2Html = renderRoute(
        "/ops/leads?page=2",
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/ops/leads",
            element: React.createElement(OpsLeadsPage),
          }),
        ),
      );
      assert(
        opsLeadsPage2Html.includes(encodeURIComponent("/ops/leads?page=2")),
        "OpsLeadsPage should embed page=2 query param in outgoing Inspect links",
      );

      // Detail page opened from filtered list resolves back to exact filtered list URL
      const backToFilteredOpsLeads = resolveContextualNavigation({
        state: null,
        search: `?returnTo=${encodedOpsLeadsReturn}`,
        allowedRole: "operations",
        currentPathname: "/ops/leads/lead-101",
        canonicalParentTo: "/ops/leads",
        canonicalParentLabel: "Lead Inventory",
        canonicalBackLabel: "Back to Lead Inventory",
        currentLabel: "Lead 101",
      });
      assert.equal(backToFilteredOpsLeads.backTo, filteredOpsLeadsUrl);
      assert.equal(backToFilteredOpsLeads.isFromRelatedRecord, false);

      // Ops Applications filtered list preserves query in Manage links
      const opsAppsFilteredHtml = renderRoute(
        "/ops/applications?stage=INTERVIEW&sort=latest_update",
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/ops/applications",
            element: React.createElement(OpsApplicationsPage),
          }),
        ),
      );
      assert(
        opsAppsFilteredHtml.includes(
          encodeURIComponent("/ops/applications?stage=INTERVIEW&sort=latest_update"),
        ),
      );

      // Ops Jobs filtered list preserves status query in Manage links
      const opsJobsFilteredHtml = renderRoute(
        "/ops/jobs?status=PAUSED",
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/ops/jobs",
            element: React.createElement(OpsJobsPage),
          }),
        ),
      );
      assert(opsJobsFilteredHtml.includes(encodeURIComponent("/ops/jobs?status=PAUSED")));

      // Ops Assignments filtered list preserves SLA filter in lead/partner links
      const opsAsgFilteredHtml = renderRoute(
        "/ops/assignments?status=ACTIVE&sla=sla_breached",
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/ops/assignments",
            element: React.createElement(OpsAssignmentsPage),
          }),
        ),
      );
      assert(
        opsAsgFilteredHtml.includes(
          encodeURIComponent("/ops/assignments?status=ACTIVE&sla=sla_breached"),
        ),
      );

      // Partner Jobs filtered list + list view embeds query in View Details links
      const partnerJobsFilteredHtml = renderRoute(
        "/partner/jobs?status=OPEN&view=list",
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/partner/jobs",
            element: React.createElement(PartnerJobsPage),
          }),
        ),
      );
      assert(
        partnerJobsFilteredHtml.includes(
          encodeURIComponent("/partner/jobs?status=OPEN&view=list"),
        ),
      );

      // Partner Leads my_active tab preserves tab & filters in workspace links
      const partnerLeadsTabHtml = renderRoute(
        "/partner/leads?tab=my_active&quick=outreach_due",
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/partner/leads",
            element: React.createElement(PartnerLeadsPage),
          }),
        ),
      );
      assert(
        partnerLeadsTabHtml.includes(
          encodeURIComponent("/partner/leads?tab=my_active&quick=outreach_due"),
        ),
      );

      // Partner Applications filtered list embeds query in View Details links
      const partnerAppsFilteredHtml = renderRoute(
        "/partner/applications?lifecycle=active",
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/partner/applications",
            element: React.createElement(PartnerApplicationsPage),
          }),
        ),
      );
      assert(
        partnerAppsFilteredHtml.includes(
          encodeURIComponent("/partner/applications?lifecycle=active"),
        ),
      );

      return "URL search param restoration and contextual list return verified across all Ops & Partner lists.";
    },
  );

  // 27. Partner Related-Record Round-Trips & MemoryRouter History Stack Behavior
  check(
    "S6-15",
    "Partner related-record round-trips (Lead -> App -> Lead, App -> Lead -> App, My Day -> Lead) & history stack consistency",
    () => {
      const s = useWorkspaceStore.getState();
      const partnerApp =
        s.applications.find((a) => a.partnerId === DEMO_PARTNER_ID) ??
        s.applications[0];

      // Partner Lead Detail -> Application Detail -> back to SAME Partner Lead Detail
      const partnerLeadHtml = renderRoute(
        `/partner/leads/${partnerApp.leadId}`,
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
        partnerLeadHtml.includes(
          `/partner/applications/${partnerApp.id}?returnTo=${encodeURIComponent(`/partner/leads/${partnerApp.leadId}`)}`,
        ) || partnerLeadHtml.includes(`/partner/jobs/${partnerApp.jobId}?returnTo=`),
      );

      const partnerAppFromLeadHtml = renderRoute(
        `/partner/applications/${partnerApp.id}?returnTo=${encodeURIComponent(`/partner/leads/${partnerApp.leadId}`)}`,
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
        partnerAppFromLeadHtml.includes(`href="/partner/leads/${partnerApp.leadId}"`),
      );
      assert(
        partnerAppFromLeadHtml.includes(`Back to Lead (${partnerApp.leadId})`),
      );

      // Partner Application Detail -> Related Lead Workspace -> back to SAME Partner Application Detail
      const partnerLeadFromAppHtml = renderRoute(
        `/partner/leads/${partnerApp.leadId}?returnTo=${encodeURIComponent(`/partner/applications/${partnerApp.id}`)}`,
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
        partnerLeadFromAppHtml.includes(
          `href="/partner/applications/${partnerApp.id}"`,
        ),
      );
      assert(
        partnerLeadFromAppHtml.includes(`Back to Application (${partnerApp.id})`),
      );

      // Partner Job Detail preserves returnTo when opened from Leads or Application
      const partnerJobFromAppHtml = renderRoute(
        `/partner/jobs/${partnerApp.jobId}?returnTo=${encodeURIComponent(`/partner/applications/${partnerApp.id}`)}`,
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/partner/jobs/:jobId",
            element: React.createElement(PartnerJobDetailPage),
          }),
        ),
      );
      assert(
        partnerJobFromAppHtml.includes(`href="/partner/applications/${partnerApp.id}"`),
      );
      assert(partnerJobFromAppHtml.includes("Back to Application"));

      // Browser history stack simulation with MemoryRouter initialEntries + initialIndex
      const historyEntries = [
        "/ops/leads?status=CLAIMED",
        `/ops/leads/${partnerApp.leadId}?returnTo=${encodeURIComponent("/ops/leads?status=CLAIMED")}`,
        `/ops/applications/${partnerApp.id}?returnTo=${encodeURIComponent(`/ops/leads/${partnerApp.leadId}`)}`,
      ];
      // Simulate Back once (index 1 -> Lead Detail) and Forward again (index 2 -> App Detail)
      const backStepHtml = renderToStaticMarkup(
        React.createElement(
          MemoryRouter,
          { initialEntries: historyEntries, initialIndex: 1 },
          React.createElement(
            Routes,
            null,
            React.createElement(Route, {
              path: "/ops/leads/:leadId",
              element: React.createElement(OpsLeadDetailPage),
            }),
          ),
        ),
      );
      assert(
        backStepHtml.includes('href="/ops/leads?status=CLAIMED"'),
        "Browser Back from Application Detail to Lead Detail preserves Lead Inventory filtered return route",
      );

      const forwardStepHtml = renderToStaticMarkup(
        React.createElement(
          MemoryRouter,
          { initialEntries: historyEntries, initialIndex: 2 },
          React.createElement(
            Routes,
            null,
            React.createElement(Route, {
              path: "/ops/applications/:applicationId",
              element: React.createElement(OpsApplicationDetailPage),
            }),
          ),
        ),
      );
      assert(
        forwardStepHtml.includes(`href="/ops/leads/${partnerApp.leadId}"`),
        "Browser Forward to Application Detail preserves Lead Detail return route",
      );

      return "Partner related-record round-trips and multi-step Back/Forward browser history stacks verified.";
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

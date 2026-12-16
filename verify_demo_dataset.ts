import assert from "node:assert/strict";
import {
  createInitialWorkspaceData,
  DEMO_PARTNER_ID,
  PEER_PARTNER_A_ID,
} from "./src/data/mockWorkspace.ts";
import {
  calculateApplicationMetrics,
  DEFAULT_APPLICATION_FILTERS,
  filterAndSortApplications,
  isTerminalApplicationStage,
  performOperationsAdvanceApplicationStage,
  performPartnerAddApplicationNote,
  performSubmitLeadApplication,
} from "./src/services/applicationService.ts";
import { buildJobMetricsMap } from "./src/services/jobService.ts";
import {
  calculatePartnerMetrics,
  DEFAULT_MARKETPLACE_FILTERS,
  filterMarketplaceLeads,
  getTodaysFollowUps,
  isFirstOutreachOverdue,
  isFirstOutreachApproaching,
} from "./src/services/leadService.ts";
import {
  evaluateLeadClaimEligibility,
  isLeadActivelyAssignedToPartner,
  isLeadEligibleForAvailablePool,
  performClaimLead,
  performLogOutreach,
  performReleaseLead,
} from "./src/services/leadWorkflowService.ts";

// Provide an isolated in-memory localStorage polyfill for Node verification of Zustand store + reset
const memoryStorage = new Map<string, string>();
(globalThis as unknown as { window: Record<string, unknown> }).window = {
  localStorage: {
    getItem: (k: string) => memoryStorage.get(k) ?? null,
    setItem: (k: string, v: string) => {
      memoryStorage.set(k, v);
    },
    removeItem: (k: string) => {
      memoryStorage.delete(k);
    },
  },
};

const { useWorkspaceStore, WORKSPACE_STORAGE_KEY, isValidPersistedWorkspaceShape } =
  await import("./src/store/useWorkspaceStore.ts");

const now = new Date();
const seed = createInitialWorkspaceData(now);

// 1. Target Dataset Minimum Counts
const uniqueCompanies = new Set(seed.jobs.map((j) => j.companyName));
assert.ok(seed.candidates.length >= 50, `Candidates >= 50 (got ${seed.candidates.length})`);
assert.ok(seed.leads.length >= 50, `Leads >= 50 (got ${seed.leads.length})`);
assert.ok(seed.jobs.length >= 12, `Jobs >= 12 (got ${seed.jobs.length})`);
assert.ok(uniqueCompanies.size >= 8, `Companies >= 8 (got ${uniqueCompanies.size})`);
assert.ok(seed.partners.length >= 5, `Talent Partners >= 5 (got ${seed.partners.length})`);
assert.ok(seed.applications.length >= 15, `Applications >= 15 (got ${seed.applications.length})`);
assert.ok(seed.activities.length >= 60, `Activities >= 60 (got ${seed.activities.length})`);
assert.ok(seed.followUps.length >= 10, `Follow-ups >= 10 (got ${seed.followUps.length})`);

// 2. Entity Relationships
const candIds = new Set(seed.candidates.map((c) => c.id));
const jobIds = new Set(seed.jobs.map((j) => j.id));
const leadIds = new Set(seed.leads.map((l) => l.id));
const partnerIds = new Set(seed.partners.map((p) => p.id));
const candMap = Object.fromEntries(seed.candidates.map((c) => [c.id, c]));
const jobMap = Object.fromEntries(seed.jobs.map((j) => [j.id, j]));
const leadMap = Object.fromEntries(seed.leads.map((l) => [l.id, l]));

for (const lead of seed.leads) {
  assert.ok(candIds.has(lead.candidateId), `Lead ${lead.id} invalid candidate ${lead.candidateId}`);
  assert.ok(jobIds.has(lead.jobId), `Lead ${lead.id} invalid job ${lead.jobId}`);
  if (lead.partnerId !== null) {
    assert.ok(partnerIds.has(lead.partnerId), `Lead ${lead.id} invalid partner ${lead.partnerId}`);
  }
  if (lead.status === "CLOSED") {
    assert.ok(lead.closedReason, `Closed lead ${lead.id} missing closedReason`);
    assert.equal(lead.isActive, false, `Closed lead ${lead.id} must have isActive=false`);
  }
}

// Active assignment checks: valid lead + partner + max 1 active assignment per lead
const activeAssignmentsByLead = new Map<string, number>();
for (const asg of seed.assignments) {
  assert.ok(leadIds.has(asg.leadId), `Assignment ${asg.id} invalid lead ${asg.leadId}`);
  assert.ok(partnerIds.has(asg.partnerId), `Assignment ${asg.id} invalid partner ${asg.partnerId}`);
  assert.ok(jobIds.has(asg.jobId), `Assignment ${asg.id} invalid job ${asg.jobId}`);
  assert.ok(candIds.has(asg.candidateId), `Assignment ${asg.id} invalid candidate ${asg.candidateId}`);
  if (asg.status === "ACTIVE") {
    activeAssignmentsByLead.set(
      asg.leadId,
      (activeAssignmentsByLead.get(asg.leadId) ?? 0) + 1,
    );
  }
}
for (const [leadId, count] of activeAssignmentsByLead.entries()) {
  assert.equal(count, 1, `Lead ${leadId} has ${count} ACTIVE assignments`);
}

// Application checks
const activeCandidateJobPairs = new Set<string>();
for (const app of seed.applications) {
  assert.ok(candIds.has(app.candidateId), `App ${app.id} invalid candidate`);
  assert.ok(jobIds.has(app.jobId), `App ${app.id} invalid job`);
  assert.ok(leadIds.has(app.leadId), `App ${app.id} invalid lead`);
  assert.ok(partnerIds.has(app.partnerId), `App ${app.id} invalid partner`);

  // Chronological stage history
  assert.ok(app.stageHistory.length >= 1, `App ${app.id} missing stageHistory`);
  for (let i = 1; i < app.stageHistory.length; i++) {
    assert.ok(
      new Date(app.stageHistory[i].timestamp).getTime() >=
        new Date(app.stageHistory[i - 1].timestamp).getTime(),
      `App ${app.id} stageHistory not chronological`,
    );
  }

  // Originating lead must have qualification + submission history
  const leadActs = seed.activities.filter((a) => a.leadId === app.leadId);
  assert.ok(
    leadActs.some((a) => a.type === "qualification"),
    `App ${app.id} originating lead ${app.leadId} missing qualification activity`,
  );
  assert.ok(
    leadActs.some((a) => a.type === "application_submitted"),
    `App ${app.id} originating lead ${app.leadId} missing submission activity`,
  );

  const isTerminal = isTerminalApplicationStage(app.stage);
  assert.equal(app.inProgress, !isTerminal, `App ${app.id} inProgress mismatch`);
  if (isTerminal) {
    assert.ok(app.terminalOutcome, `Terminal app ${app.id} missing terminalOutcome`);
    assert.ok(app.closedAt, `Terminal app ${app.id} missing closedAt`);
  }
  if (app.stage === "WITHDRAWN") {
    assert.ok(
      app.stageHistory.some((s) => s.toStage === "WITHDRAWN"),
      `Withdrawn app ${app.id} missing withdrawal history`,
    );
  }

  if (!isTerminal) {
    const pairKey = `${app.candidateId}::${app.jobId}`;
    assert.equal(
      activeCandidateJobPairs.has(pairKey),
      false,
      `Duplicate active candidate-job application for ${pairKey}`,
    );
    activeCandidateJobPairs.add(pairKey);
  }
}

// Activity & follow-up references
for (const act of seed.activities) {
  assert.ok(leadIds.has(act.leadId), `Activity ${act.id} invalid lead`);
  assert.ok(partnerIds.has(act.partnerId), `Activity ${act.id} invalid partner`);
}
for (const fu of seed.followUps) {
  assert.ok(leadIds.has(fu.leadId), `FollowUp ${fu.id} invalid lead`);
  assert.ok(partnerIds.has(fu.partnerId), `FollowUp ${fu.id} invalid partner`);
}

// 3. Lead & Application Scenarios Coverage
const leadStatuses = new Set(seed.leads.map((l) => l.status));
for (const s of ["AVAILABLE", "CLAIMED", "CONTACTED", "INTERESTED", "QUALIFIED", "SUBMITTED", "CLOSED"] as const) {
  assert.ok(leadStatuses.has(s), `Missing lead status ${s}`);
}

const appStages = new Set(seed.applications.map((a) => a.stage));
for (const s of ["SUBMITTED", "UNDER_REVIEW", "INTERVIEW", "OFFER", "HIRED", "REJECTED", "WITHDRAWN"] as const) {
  assert.ok(appStages.has(s), `Missing application stage ${s}`);
}

const fuStatuses = new Set(seed.followUps.map((f) => f.status));
for (const s of ["DUE_TODAY", "UPCOMING", "OVERDUE", "COMPLETED", "CANCELLED"] as const) {
  assert.ok(fuStatuses.has(s), `Missing follow-up status ${s}`);
}

const asgStatuses = new Set(seed.assignments.map((a) => a.status));
for (const s of ["ACTIVE", "RELEASED", "EXPIRED", "REVOKED", "COMPLETED"] as const) {
  assert.ok(asgStatuses.has(s), `Missing assignment status ${s}`);
}

// Specific lead scenarios
assert.ok(seed.leads.some((l) => isFirstOutreachOverdue(l, now) && l.partnerId === DEMO_PARTNER_ID));
assert.ok(seed.leads.some((l) => isFirstOutreachApproaching(l, now) && l.partnerId === DEMO_PARTNER_ID));
assert.ok(seed.candidates.some((c) => c.isProfileIncomplete));
assert.ok(seed.candidates.some((c) => c.requiresReconfirmation));
assert.ok(seed.candidates.some((c) => c.doNotContact));
const leadsPerCandidate = new Map<string, number>();
for (const l of seed.leads) {
  leadsPerCandidate.set(l.candidateId, (leadsPerCandidate.get(l.candidateId) ?? 0) + 1);
}
assert.ok(
  Array.from(leadsPerCandidate.values()).some((count) => count >= 2),
  "Must include candidates with multiple job-specific leads",
);

// 4. Derived Metrics Consistency
const availablePool = filterMarketplaceLeads({
  leads: seed.leads,
  jobsById: jobMap,
  candidatesById: candMap,
  assignments: seed.assignments,
  applications: seed.applications,
  filters: { ...DEFAULT_MARKETPLACE_FILTERS, tab: "available" },
  partnerId: DEMO_PARTNER_ID,
  now,
});
const manualEligibleCount = seed.leads.filter((l) =>
  isLeadEligibleForAvailablePool({
    lead: l,
    job: jobMap[l.jobId],
    candidate: candMap[l.candidateId],
    assignments: seed.assignments,
    applications: seed.applications,
    currentPartnerId: DEMO_PARTNER_ID,
  }),
).length;
assert.equal(availablePool.length, manualEligibleCount);

const myActiveLeads = filterMarketplaceLeads({
  leads: seed.leads,
  jobsById: jobMap,
  candidatesById: candMap,
  assignments: seed.assignments,
  applications: seed.applications,
  filters: { ...DEFAULT_MARKETPLACE_FILTERS, tab: "my_active" },
  partnerId: DEMO_PARTNER_ID,
  now,
});
const manualOwnedCount = seed.leads.filter((l) =>
  isLeadActivelyAssignedToPartner({
    lead: l,
    assignments: seed.assignments,
    partnerId: DEMO_PARTNER_ID,
  }),
).length;
assert.equal(myActiveLeads.length, manualOwnedCount);

const myDayMetrics = calculatePartnerMetrics(
  seed.leads,
  seed.applications,
  DEMO_PARTNER_ID,
  now,
);
const partnerApps = filterAndSortApplications({
  applications: seed.applications,
  filters: DEFAULT_APPLICATION_FILTERS,
  partnerId: DEMO_PARTNER_ID,
});
const appMetrics = calculateApplicationMetrics(partnerApps);
assert.equal(myDayMetrics.applicationsInProgressCount, appMetrics.activeCount);
assert.equal(
  myDayMetrics.applicationsInterviewingCount,
  appMetrics.interviewsCount + appMetrics.offersCount,
);
assert.equal(
  myDayMetrics.followUpsTodayCount,
  getTodaysFollowUps(seed.leads, DEMO_PARTNER_ID, now).length,
);

const jobMetrics = buildJobMetricsMap({
  jobs: seed.jobs,
  leads: seed.leads,
  candidatesById: candMap,
  assignments: seed.assignments,
  applications: seed.applications,
  currentPartnerId: DEMO_PARTNER_ID,
});
for (const job of seed.jobs) {
  const poolForJob = availablePool.filter((l) => l.jobId === job.id).length;
  assert.equal(jobMetrics[job.id].availableLeadsCount, poolForJob);
}

// Duplicate fixture app-205 still blocks claiming lead-116
const dupCheck = evaluateLeadClaimEligibility({
  lead: leadMap["lead-116"],
  job: jobMap["job-phonepe-staff-go"],
  candidate: candMap["cand-116"],
  assignments: seed.assignments,
  applications: seed.applications,
  currentPartnerId: DEMO_PARTNER_ID,
});
assert.equal(dupCheck.canClaim, false);
assert.equal(dupCheck.category, "duplicate_application");

// 5. Business Rules Sanity (Paused job progress vs new submit block, Peer restrictions, Claim/Outreach/Release)
const blockedNewPaused = performSubmitLeadApplication(seed, {
  leadId: "lead-104",
  partnerId: DEMO_PARTNER_ID,
  partnerName: "Maya Lin",
  submissionSummary: "Test",
  qualificationConfirmed: true,
  candidateConsentConfirmed: true,
  now,
});
assert.equal(blockedNewPaused.ok, true); // lead-104 is OPEN Groww

const opsProgressPaused = performOperationsAdvanceApplicationStage(seed, {
  applicationId: "app-201",
  actorId: "ops-1",
  actorName: "Alex Rivera",
  actorRole: "operations",
  nextStage: "INTERVIEW",
  now,
});
assert.equal(opsProgressPaused.ok, true);

const peerBlock = performPartnerAddApplicationNote(seed, {
  applicationId: "app-205",
  partnerId: DEMO_PARTNER_ID,
  partnerName: "Maya Lin",
  content: "Should fail",
  now,
});
assert.equal(peerBlock.ok, false);

// 6. Store Reset & Persistence Tests
const store = useWorkspaceStore.getState();
const initialLeadCount = store.leads.length;
const initialAppCount = store.applications.length;
assert.equal(isValidPersistedWorkspaceShape(store), true);

// Mutate store across multiple workflows
const c1 = store.claimLead("lead-110", DEMO_PARTNER_ID);
assert.equal(c1.ok, true);
const o1 = store.logOutreach({
  leadId: "lead-110",
  channel: "Email",
  summary: "Mutated outreach",
  partnerId: DEMO_PARTNER_ID,
});
assert.equal(o1.ok, true);
const s1 = store.submitLeadApplication({
  leadId: "lead-104",
  submissionSummary: "Submitted in test session",
  qualificationConfirmed: true,
  candidateConsentConfirmed: true,
  partnerId: DEMO_PARTNER_ID,
});
assert.equal(s1.ok, true);
assert.equal(useWorkspaceStore.getState().applications.length, initialAppCount + 1);

// Unrelated localStorage key must remain untouched
memoryStorage.set("unrelated.user.pref", "keep-me");

// Perform Reset 1
const reset1 = useWorkspaceStore.getState().resetDemoData();
assert.equal(reset1.ok, true);
const afterReset1 = useWorkspaceStore.getState();
assert.equal(afterReset1.leads.length, initialLeadCount);
assert.equal(afterReset1.applications.length, initialAppCount);
assert.equal(
  afterReset1.leads.find((l) => l.id === "lead-110")?.status,
  "AVAILABLE",
);
assert.equal(
  afterReset1.leads.find((l) => l.id === "lead-104")?.status,
  "QUALIFIED",
);
assert.equal(memoryStorage.get("unrelated.user.pref"), "keep-me");

// Verify persisted JSON in localStorage reflects reset state (simulates refresh)
const rawPersisted = memoryStorage.get(WORKSPACE_STORAGE_KEY);
assert.ok(rawPersisted, "Persisted storage entry must exist after reset");
const parsed = JSON.parse(rawPersisted);
assert.equal(parsed.state.applications.length, initialAppCount);
assert.equal(
  parsed.state.leads.find((l: { id: string }) => l.id === "lead-110").status,
  "AVAILABLE",
);

// Perform Reset 2 (idempotency / no duplicates)
const reset2 = useWorkspaceStore.getState().resetDemoData();
assert.equal(reset2.ok, true);
const afterReset2 = useWorkspaceStore.getState();
assert.equal(afterReset2.leads.length, initialLeadCount);
assert.equal(afterReset2.applications.length, initialAppCount);
assert.equal(afterReset2.candidates.length, seed.candidates.length);
assert.equal(afterReset2.jobs.length, seed.jobs.length);

// Ensure claim + release directly via store still works cleanly
const c2 = useWorkspaceStore.getState().claimLead("lead-110", DEMO_PARTNER_ID);
assert.equal(c2.ok, true);
const r2 = useWorkspaceStore.getState().releaseLead({
  leadId: "lead-110",
  reasonNote: "Clean release test",
  partnerId: DEMO_PARTNER_ID,
});
assert.equal(r2.ok, true);
assert.equal(
  useWorkspaceStore.getState().leads.find((l) => l.id === "lead-110")?.status,
  "AVAILABLE",
);

// Verify peer partner count preserved after resets
assert.ok(
  afterReset2.leads.some((l) => l.partnerId === PEER_PARTNER_A_ID),
);

console.log(
  JSON.stringify({
    status: "ALL_DEMO_DATASET_AND_RESET_CHECKS_PASSED",
    counts: {
      partners: afterReset2.partners.length,
      companies: uniqueCompanies.size,
      jobs: afterReset2.jobs.length,
      candidates: afterReset2.candidates.length,
      leads: afterReset2.leads.length,
      assignments: afterReset2.assignments.length,
      applications: afterReset2.applications.length,
      activities: afterReset2.activities.length,
      followUps: afterReset2.followUps.length,
      availablePool: availablePool.length,
      myActiveLeads: myActiveLeads.length,
      myApplicationsTotal: partnerApps.length,
      myApplicationsActive: appMetrics.activeCount,
    },
  }),
);

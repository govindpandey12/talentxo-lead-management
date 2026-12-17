import {
  calculateApplicationMetrics,
  hasActiveCandidateJobApplication,
  isTerminalApplicationStage,
} from "@/services/applicationService";
import { buildJobMetricsMap } from "@/services/jobService";
import {
  EXPIRING_ASSIGNMENT_THRESHOLD_HOURS,
  FIRST_OUTREACH_SLA_HOURS,
  getFirstOutreachDeadline,
  isAssignmentExpiringSoon,
  isFirstOutreachOverdue,
  LEAD_STATUS_META,
} from "@/services/leadService";
import {
  ASSIGNMENT_DURATION_DAYS,
  getActiveAssignmentForLead,
  isLeadGloballyEligibleForAssignment,
} from "@/services/leadWorkflowService";
import type {
  ApplicationRecord,
  AssignmentStatus,
  CandidateProfile,
  FollowUpRecord,
  Job,
  JobLeadMetrics,
  JobStatus,
  Lead,
  LeadAssignment,
  PartnerActivity,
  PartnerActivityType,
  TalentPartnerRecord,
  UserRole,
} from "@/types";

export const DEFAULT_OPS_ACTOR_ID = "demo-ops-1";
export const DEFAULT_OPS_ACTOR_NAME = "Alex Rivera (Operations)";

/** Documented prototype assumption for active non-submitted lead inactivity alerts. */
export const OPS_INACTIVITY_THRESHOLD_HOURS = 48;

/** Documented prototype assumption for early review/client-review application staleness alerts. */
export const OPS_STALE_APPLICATION_THRESHOLD_HOURS = 48;

export interface OpsWorkspaceSlice {
  partners: TalentPartnerRecord[];
  jobs: Job[];
  candidates: CandidateProfile[];
  leads: Lead[];
  assignments: LeadAssignment[];
  applications: ApplicationRecord[];
  activities: PartnerActivity[];
  followUps: FollowUpRecord[];
}

export type OpsWorkflowResult =
  | {
      ok: true;
      state: OpsWorkspaceSlice;
      message: string;
    }
  | { ok: false; error: string };

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function addHoursIso(base: Date, hours: number): string {
  return new Date(base.getTime() + hours * 60 * 60 * 1000).toISOString();
}

function addDaysIso(base: Date, days: number): string {
  return addHoursIso(base, days * 24);
}

export type AssignmentSlaCode =
  | "within_window"
  | "sla_breached"
  | "expiring_soon"
  | "timestamp_expired"
  | "completed"
  | "released"
  | "revoked"
  | "expired_status";

export interface AssignmentSlaMeta {
  code: AssignmentSlaCode;
  label: string;
  badgeClass: string;
  isTimestampExpiredWhileActive: boolean;
  isSlaBreached: boolean;
}

export function getAssignmentSlaMeta(
  assignment: LeadAssignment,
  lead: Lead | undefined,
  now: Date = new Date(),
): AssignmentSlaMeta {
  if (assignment.status === "COMPLETED") {
    return {
      code: "completed",
      label: "Completed (Submitted)",
      badgeClass: "border-blue-200 bg-blue-50 text-blue-700",
      isTimestampExpiredWhileActive: false,
      isSlaBreached: false,
    };
  }
  if (assignment.status === "RELEASED") {
    return {
      code: "released",
      label: "Released",
      badgeClass: "border-slate-200 bg-slate-100 text-slate-700",
      isTimestampExpiredWhileActive: false,
      isSlaBreached: false,
    };
  }
  if (assignment.status === "REVOKED") {
    return {
      code: "revoked",
      label: "Revoked / Reassigned",
      badgeClass: "border-rose-200 bg-rose-50 text-rose-700",
      isTimestampExpiredWhileActive: false,
      isSlaBreached: false,
    };
  }
  if (assignment.status === "EXPIRED") {
    return {
      code: "expired_status",
      label: "Expired",
      badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
      isTimestampExpiredWhileActive: false,
      isSlaBreached: false,
    };
  }

  // assignment.status === "ACTIVE"
  const expiresMs = new Date(assignment.expiresAt).getTime();
  const isExpiredByTime = expiresMs <= now.getTime();
  const hasMeaningfulActivity = Boolean(
    assignment.firstMeaningfulActivityAt ?? lead?.firstMeaningfulActivityAt,
  );
  const slaDeadlineMs = new Date(assignment.firstActivityDeadlineAt).getTime();
  const isBreached = !hasMeaningfulActivity && now.getTime() > slaDeadlineMs;

  if (isExpiredByTime) {
    return {
      code: "timestamp_expired",
      label: "Past 7d Expiry (Retained)",
      badgeClass: "border-rose-200 bg-rose-50 text-rose-800",
      isTimestampExpiredWhileActive: true,
      isSlaBreached: isBreached,
    };
  }

  if (isBreached) {
    return {
      code: "sla_breached",
      label: "24h SLA Breached (Retained)",
      badgeClass: "border-rose-200 bg-rose-50 text-rose-700",
      isTimestampExpiredWhileActive: false,
      isSlaBreached: true,
    };
  }

  const remainingHours = (expiresMs - now.getTime()) / (60 * 60 * 1000);
  if (remainingHours > 0 && remainingHours <= EXPIRING_ASSIGNMENT_THRESHOLD_HOURS) {
    return {
      code: "expiring_soon",
      label: "Expiring Soon (<48h)",
      badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
      isTimestampExpiredWhileActive: false,
      isSlaBreached: false,
    };
  }

  return {
    code: "within_window",
    label: hasMeaningfulActivity ? "SLA Met · On Track" : "Awaiting First Outreach",
    badgeClass: hasMeaningfulActivity
      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
      : "border-blue-200 bg-blue-50 text-blue-700",
    isTimestampExpiredWhileActive: false,
    isSlaBreached: false,
  };
}

export interface OpsOverviewMetrics {
  totalCandidates: number;
  totalLeads: number;
  availableLeads: number;
  assignedLeads: number;
  storedActiveAssignments: number;
  withinWindowActiveAssignments: number;
  timestampExpiredActiveAssignments: number;
  leadsRequiringAttention: number;
  firstOutreachSlaBreaches: number;
  expiringAssignments: number;
  activeApplications: number;
  applicationsInInterview: number;
  offers: number;
  hiredApplications: number;
  totalApplications: number;
}

export type OpsAttentionSeverity = "violation" | "warning";

export type OpsAttentionCategory =
  | "sla_overdue"
  | "assignment_timestamp_expired"
  | "followup_overdue"
  | "assignment_expiring"
  | "lead_inactive"
  | "stale_profile"
  | "incomplete_profile"
  | "application_attention"
  | "paused_or_closed_job_lead";

export interface OpsAttentionItem {
  id: string;
  severity: OpsAttentionSeverity;
  category: OpsAttentionCategory;
  badgeLabel: string;
  title: string;
  detail: string;
  targetRoute: string;
  targetLabel: string;
  leadId?: string;
  applicationId?: string;
  jobId?: string;
}

export function buildOpsAttentionQueue(
  state: OpsWorkspaceSlice,
  now: Date = new Date(),
): OpsAttentionItem[] {
  const items: OpsAttentionItem[] = [];
  const jobsById = Object.fromEntries(state.jobs.map((j) => [j.id, j]));
  const candsById = Object.fromEntries(state.candidates.map((c) => [c.id, c]));
  const partnersById = Object.fromEntries(state.partners.map((p) => [p.id, p]));
  const leadsById = Object.fromEntries(state.leads.map((l) => [l.id, l]));

  // 1. Policy Violations: 24h first outreach SLA overdue
  for (const lead of state.leads) {
    if (isFirstOutreachOverdue(lead, now)) {
      const owner = lead.partnerId ? partnersById[lead.partnerId]?.name ?? lead.partnerId : "Unassigned";
      items.push({
        id: `ops-att-sla-${lead.id}`,
        severity: "violation",
        category: "sla_overdue",
        badgeLabel: "Policy Violation · 24h SLA",
        title: `${lead.candidateName} — ${lead.jobTitle}`,
        detail: `Owned by ${owner}. 24-hour first meaningful activity SLA missed (ownership retained until Operations action).`,
        targetRoute: `/ops/leads/${lead.id}`,
        targetLabel: "Inspect Lead",
        leadId: lead.id,
      });
    }
  }

  // 2. Policy Violations: Stored ACTIVE assignments past 7-day timestamp expiry
  for (const asg of state.assignments) {
    if (asg.status === "ACTIVE" && new Date(asg.expiresAt).getTime() <= now.getTime()) {
      const lead = leadsById[asg.leadId];
      const owner = partnersById[asg.partnerId]?.name ?? asg.partnerId;
      items.push({
        id: `ops-att-exp-${asg.id}`,
        severity: "violation",
        category: "assignment_timestamp_expired",
        badgeLabel: "Policy Violation · Past 7d Expiry",
        title: `${lead?.candidateName ?? asg.candidateId} — ${lead?.jobTitle ?? asg.jobId}`,
        detail: `Assignment ${asg.id} for ${owner} remains stored ACTIVE past 7-day expiry (${new Date(asg.expiresAt).toLocaleDateString()}). Needs review/release.`,
        targetRoute: `/ops/assignments`,
        targetLabel: "Open Monitor",
        leadId: asg.leadId,
      });
    }
  }

  // 3. Policy Violations / Urgent Action: Overdue Follow-ups
  for (const fu of state.followUps) {
    const isOverdueStatus = fu.status === "OVERDUE";
    const isPastPending =
      (fu.status === "DUE_TODAY" || fu.status === "UPCOMING") &&
      new Date(fu.scheduledAt).getTime() < now.getTime();
    if (isOverdueStatus || isPastPending) {
      const owner = partnersById[fu.partnerId]?.name ?? fu.partnerId;
      items.push({
        id: `ops-att-fu-${fu.id}`,
        severity: "violation",
        category: "followup_overdue",
        badgeLabel: "Overdue Follow-up",
        title: `${fu.candidateName} — ${fu.jobTitle}`,
        detail: `Scheduled for ${owner}: "${fu.note}"`,
        targetRoute: `/ops/leads/${fu.leadId}`,
        targetLabel: "Inspect Lead",
        leadId: fu.leadId,
      });
    }
  }

  // 4. Warnings: Assignments expiring soon (<48h)
  for (const lead of state.leads) {
    if (isAssignmentExpiringSoon(lead, now)) {
      const owner = lead.partnerId ? partnersById[lead.partnerId]?.name ?? lead.partnerId : "Partner";
      items.push({
        id: `ops-att-expiring-${lead.id}`,
        severity: "warning",
        category: "assignment_expiring",
        badgeLabel: "Warning · Expiring <48h",
        title: `${lead.candidateName} — ${lead.jobTitle}`,
        detail: `Assigned to ${owner}. 7-day window expiring soon without submission.`,
        targetRoute: `/ops/assignments`,
        targetLabel: "Review Assignment",
        leadId: lead.id,
      });
    }
  }

  // 5. Warnings: Leads with no recent activity (> 48h, non-submitted/non-closed active ownership)
  for (const lead of state.leads) {
    if (
      lead.isActive &&
      lead.partnerId !== null &&
      lead.status !== "AVAILABLE" &&
      lead.status !== "SUBMITTED" &&
      lead.status !== "CLOSED" &&
      lead.lastActivityAt
    ) {
      const inactiveHours =
        (now.getTime() - new Date(lead.lastActivityAt).getTime()) / (60 * 60 * 1000);
      if (inactiveHours > OPS_INACTIVITY_THRESHOLD_HOURS) {
        const owner = partnersById[lead.partnerId]?.name ?? lead.partnerId;
        items.push({
          id: `ops-att-inactive-${lead.id}`,
          severity: "warning",
          category: "lead_inactive",
          badgeLabel: `Warning · Inactive >${OPS_INACTIVITY_THRESHOLD_HOURS}h`,
          title: `${lead.candidateName} — ${lead.jobTitle}`,
          detail: `No activity for ${Math.round(inactiveHours)}h under ${owner} (${LEAD_STATUS_META[lead.status].label}).`,
          targetRoute: `/ops/leads/${lead.id}`,
          targetLabel: "Inspect Lead",
          leadId: lead.id,
        });
      }
    }
  }

  // 6. Warnings: Applications needing operational attention (SUBMITTED/UNDER_REVIEW > 48h or on PAUSED/CLOSED job)
  for (const app of state.applications) {
    if (isTerminalApplicationStage(app.stage)) continue;
    const job = jobsById[app.jobId];
    const ageHours =
      (now.getTime() - new Date(app.updatedAt).getTime()) / (60 * 60 * 1000);
    const isStaleEarly =
      (app.stage === "SUBMITTED" || app.stage === "UNDER_REVIEW") &&
      ageHours >= OPS_STALE_APPLICATION_THRESHOLD_HOURS;
    const isPausedOrClosed = job && job.status !== "OPEN";
    if (isStaleEarly || isPausedOrClosed) {
      items.push({
        id: `ops-att-app-${app.id}`,
        severity: "warning",
        category: "application_attention",
        badgeLabel: isPausedOrClosed
          ? `Warning · App on ${job.status} Job`
          : "Warning · App Review Needed",
        title: `${app.candidateName} — ${app.jobTitle}`,
        detail: isPausedOrClosed
          ? `Application in ${app.stage} on ${job.status} job (${app.clientName}); Ops can progress or close.`
          : `Application waiting in ${app.stage} for ${Math.round(ageHours)}h without stage movement.`,
        targetRoute: `/ops/applications/${app.id}`,
        targetLabel: "Manage App",
        applicationId: app.id,
        leadId: app.leadId,
      });
    }
  }

  // 7. Warnings: Leads tied to PAUSED or CLOSED jobs (non-closed, non-submitted)
  for (const lead of state.leads) {
    const job = jobsById[lead.jobId];
    if (
      job &&
      job.status !== "OPEN" &&
      lead.status !== "CLOSED" &&
      lead.status !== "SUBMITTED"
    ) {
      items.push({
        id: `ops-att-jobstate-${lead.id}`,
        severity: "warning",
        category: "paused_or_closed_job_lead",
        badgeLabel: `Warning · Job ${job.status}`,
        title: `${lead.candidateName} — ${lead.jobTitle}`,
        detail: `Lead is ${LEAD_STATUS_META[lead.status].label} while requisition is ${job.status}; claims & submissions paused.`,
        targetRoute: `/ops/jobs/${job.id}`,
        targetLabel: "Manage Job",
        leadId: lead.id,
        jobId: job.id,
      });
    }
  }

  // 8. Warnings: Stale & Incomplete active candidate profiles
  for (const lead of state.leads) {
    if (lead.status === "CLOSED") continue;
    const cand = candsById[lead.candidateId];
    if (!cand) continue;
    if (cand.requiresReconfirmation) {
      items.push({
        id: `ops-att-stale-${lead.id}`,
        severity: "warning",
        category: "stale_profile",
        badgeLabel: "Warning · Stale Profile",
        title: `${lead.candidateName} — ${lead.jobTitle}`,
        detail: `Profile freshness "${cand.freshnessLabel}" requires reconfirmation before submission.`,
        targetRoute: `/ops/leads/${lead.id}`,
        targetLabel: "Inspect Lead",
        leadId: lead.id,
      });
    }
    if (cand.isProfileIncomplete) {
      items.push({
        id: `ops-att-incomplete-${lead.id}`,
        severity: "warning",
        category: "incomplete_profile",
        badgeLabel: "Warning · Incomplete Profile",
        title: `${lead.candidateName} — ${lead.jobTitle}`,
        detail: cand.completenessNotes ?? "Candidate compensation or notice period incomplete.",
        targetRoute: `/ops/leads/${lead.id}`,
        targetLabel: "Inspect Lead",
        leadId: lead.id,
      });
    }
  }

  // Violations first, then warnings
  return items.sort((a, b) => {
    if (a.severity !== b.severity) {
      return a.severity === "violation" ? -1 : 1;
    }
    return a.id.localeCompare(b.id);
  });
}

export function calculateOpsOverviewMetrics(
  state: OpsWorkspaceSlice,
  now: Date = new Date(),
): OpsOverviewMetrics {
  const jobsById = Object.fromEntries(state.jobs.map((j) => [j.id, j]));
  const candsById = Object.fromEntries(state.candidates.map((c) => [c.id, c]));

  const availableLeads = state.leads.filter((lead) =>
    isLeadGloballyEligibleForAssignment({
      lead,
      job: jobsById[lead.jobId],
      candidate: candsById[lead.candidateId],
      assignments: state.assignments,
      applications: state.applications,
    }),
  ).length;

  const assignedLeads = state.leads.filter(
    (lead) =>
      lead.isActive && lead.partnerId !== null && lead.status !== "AVAILABLE",
  ).length;

  const activeAssignments = state.assignments.filter((a) => a.status === "ACTIVE");
  const withinWindowActiveAssignments = activeAssignments.filter(
    (a) => new Date(a.expiresAt).getTime() > now.getTime(),
  ).length;
  const timestampExpiredActiveAssignments = activeAssignments.filter(
    (a) => new Date(a.expiresAt).getTime() <= now.getTime(),
  ).length;

  const firstOutreachSlaBreaches = state.leads.filter((l) =>
    isFirstOutreachOverdue(l, now),
  ).length;
  const expiringAssignments = state.leads.filter((l) =>
    isAssignmentExpiringSoon(l, now),
  ).length;

  const attentionItems = buildOpsAttentionQueue(state, now);
  const uniqueAttentionLeads = new Set(
    attentionItems.map((item) => item.leadId).filter(Boolean),
  );

  const appMetrics = calculateApplicationMetrics(state.applications);

  return {
    totalCandidates: state.candidates.length,
    totalLeads: state.leads.length,
    availableLeads,
    assignedLeads,
    storedActiveAssignments: activeAssignments.length,
    withinWindowActiveAssignments,
    timestampExpiredActiveAssignments,
    leadsRequiringAttention: uniqueAttentionLeads.size,
    firstOutreachSlaBreaches,
    expiringAssignments,
    activeApplications: appMetrics.activeCount,
    applicationsInInterview: appMetrics.interviewsCount,
    offers: appMetrics.offersCount,
    hiredApplications: appMetrics.hiredCount,
    totalApplications: appMetrics.totalCount,
  };
}

export interface OpsPartnerWorkloadSummary {
  partner: TalentPartnerRecord;
  activeAssignments: number;
  overdueSlaCount: number;
  expiringSoonCount: number;
  historicalAssignments: number;
  applicationsSubmitted: number;
  activeApplications: number;
  interviews: number;
  offers: number;
  hires: number;
  lastActivityAt: string | null;
}

export function buildPartnerWorkloadSummaries(
  state: OpsWorkspaceSlice,
  now: Date = new Date(),
): OpsPartnerWorkloadSummary[] {
  return state.partners.map((partner) => {
    const partnerAssignments = state.assignments.filter(
      (a) => a.partnerId === partner.id,
    );
    const activeAssignments = partnerAssignments.filter(
      (a) => a.status === "ACTIVE",
    ).length;
    const historicalAssignments = partnerAssignments.filter(
      (a) => a.status !== "ACTIVE",
    ).length;

    const partnerOwnedLeads = state.leads.filter(
      (l) => l.partnerId === partner.id && l.isActive,
    );
    const overdueSlaCount = partnerOwnedLeads.filter((l) =>
      isFirstOutreachOverdue(l, now),
    ).length;
    const expiringSoonCount = partnerOwnedLeads.filter((l) =>
      isAssignmentExpiringSoon(l, now),
    ).length;

    const partnerApps = state.applications.filter(
      (a) => a.partnerId === partner.id,
    );
    const appMetrics = calculateApplicationMetrics(partnerApps);

    const partnerActs = state.activities
      .filter((act) => act.partnerId === partner.id)
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      );

    return {
      partner,
      activeAssignments,
      overdueSlaCount,
      expiringSoonCount,
      historicalAssignments,
      applicationsSubmitted: appMetrics.totalCount,
      activeApplications: appMetrics.activeCount,
      interviews: appMetrics.interviewsCount,
      offers: appMetrics.offersCount,
      hires: appMetrics.hiredCount,
      lastActivityAt: partnerActs[0]?.timestamp ?? null,
    };
  });
}

export interface OpsJobMetrics extends JobLeadMetrics {
  totalLeadsCount: number;
  hiredCount: number;
  activeApplicationsCount: number;
}

export function buildOpsJobMetricsMap(
  state: OpsWorkspaceSlice,
): Record<string, OpsJobMetrics> {
  const candsById = Object.fromEntries(state.candidates.map((c) => [c.id, c]));
  const baseMap = buildJobMetricsMap({
    jobs: state.jobs,
    leads: state.leads,
    candidatesById: candsById,
    assignments: state.assignments,
    applications: state.applications,
    currentPartnerId: "",
  });

  const result: Record<string, OpsJobMetrics> = {};
  for (const job of state.jobs) {
    const base = baseMap[job.id];
    const jobLeads = state.leads.filter((l) => l.jobId === job.id);
    const jobApps = state.applications.filter((a) => a.jobId === job.id);
    const availableGlobalCount = jobLeads.filter((lead) =>
      isLeadGloballyEligibleForAssignment({
        lead,
        job,
        candidate: candsById[lead.candidateId],
        assignments: state.assignments,
        applications: state.applications,
      }),
    ).length;

    result[job.id] = {
      ...base,
      availableLeadsCount: availableGlobalCount,
      totalLeadsCount: jobLeads.length,
      hiredCount: jobApps.filter((a) => a.stage === "HIRED").length,
      activeApplicationsCount: jobApps.filter(
        (a) => !isTerminalApplicationStage(a.stage),
      ).length,
    };
  }
  return result;
}

export interface OpsLeadFilterParams {
  searchQuery: string;
  status: "all" | Lead["status"];
  jobId: string;
  company: string;
  partnerId: string; // "all" | "unassigned" | partnerId
  assignmentStatus: "all" | AssignmentStatus | "unassigned";
  overdueOnly: boolean;
  sortBy: "newest_created" | "oldest_created" | "latest_activity";
}

export const DEFAULT_OPS_LEAD_FILTERS: OpsLeadFilterParams = {
  searchQuery: "",
  status: "all",
  jobId: "all",
  company: "all",
  partnerId: "all",
  assignmentStatus: "all",
  overdueOnly: false,
  sortBy: "latest_activity",
};

export function filterAndSortOpsLeads(params: {
  leads: Lead[];
  assignments: LeadAssignment[];
  candidatesById: Record<string, CandidateProfile>;
  filters: OpsLeadFilterParams;
  now?: Date;
}): Lead[] {
  const {
    leads,
    assignments,
    candidatesById,
    filters,
    now = new Date(),
  } = params;
  const q = filters.searchQuery.trim().toLowerCase();

  const filtered = leads.filter((lead) => {
    if (filters.status !== "all" && lead.status !== filters.status) {
      return false;
    }
    if (filters.jobId !== "all" && lead.jobId !== filters.jobId) {
      return false;
    }
    if (filters.company !== "all" && lead.clientName !== filters.company) {
      return false;
    }
    if (filters.partnerId === "unassigned" && lead.partnerId !== null) {
      return false;
    }
    if (
      filters.partnerId !== "all" &&
      filters.partnerId !== "unassigned" &&
      lead.partnerId !== filters.partnerId
    ) {
      return false;
    }

    if (filters.assignmentStatus !== "all") {
      const activeAsg = getActiveAssignmentForLead(assignments, lead.id);
      const latestAsg = [...assignments]
        .filter((a) => a.leadId === lead.id)
        .sort(
          (a, b) =>
            new Date(b.assignedAt).getTime() - new Date(a.assignedAt).getTime(),
        )[0];
      const effectiveAsgStatus = activeAsg?.status ?? latestAsg?.status ?? "unassigned";
      if (effectiveAsgStatus !== filters.assignmentStatus) {
        return false;
      }
    }

    if (filters.overdueOnly && !isFirstOutreachOverdue(lead, now)) {
      return false;
    }

    if (!q) return true;
    const cand = candidatesById[lead.candidateId];
    return (
      lead.candidateName.toLowerCase().includes(q) ||
      lead.candidateTitle.toLowerCase().includes(q) ||
      lead.jobTitle.toLowerCase().includes(q) ||
      lead.clientName.toLowerCase().includes(q) ||
      (cand?.currentCompany.toLowerCase().includes(q) ?? false) ||
      (cand?.skills.some((s) => s.toLowerCase().includes(q)) ?? false)
    );
  });

  return [...filtered].sort((a, b) => {
    if (filters.sortBy === "newest_created") {
      return (
        new Date(b.assignedAt ?? b.updatedAt).getTime() -
        new Date(a.assignedAt ?? a.updatedAt).getTime()
      );
    }
    if (filters.sortBy === "oldest_created") {
      return (
        new Date(a.assignedAt ?? a.updatedAt).getTime() -
        new Date(b.assignedAt ?? b.updatedAt).getTime()
      );
    }
    return (
      new Date(b.lastActivityAt ?? b.updatedAt).getTime() -
      new Date(a.lastActivityAt ?? a.updatedAt).getTime()
    );
  });
}

// ============================================================================
// AUTHORIZED OPERATIONS MUTATIONS (PURE, ATOMIC, AUDITED)
// ============================================================================

export function performOperationsAssignLead(
  state: OpsWorkspaceSlice,
  params: {
    leadId: string;
    targetPartnerId: string;
    actorRole: UserRole;
    actorName?: string;
    reasonNote?: string;
    now?: Date;
  },
): OpsWorkflowResult {
  const {
    leadId,
    targetPartnerId,
    actorRole,
    actorName = DEFAULT_OPS_ACTOR_NAME,
    reasonNote = "",
    now = new Date(),
  } = params;

  if (actorRole !== "operations") {
    return {
      ok: false,
      error: "Unauthorized: Only Operations can manually assign leads.",
    };
  }

  const lead = state.leads.find((l) => l.id === leadId);
  if (!lead) return { ok: false, error: "Lead not found." };

  const targetPartner = state.partners.find((p) => p.id === targetPartnerId);
  if (!targetPartner) {
    return { ok: false, error: "Selected Talent Partner not found." };
  }

  const job = state.jobs.find((j) => j.id === lead.jobId);
  const candidate = state.candidates.find((c) => c.id === lead.candidateId);

  if (
    !isLeadGloballyEligibleForAssignment({
      lead,
      job,
      candidate,
      assignments: state.assignments,
      applications: state.applications,
    })
  ) {
    return {
      ok: false,
      error:
        "Lead is not eligible for manual assignment (must be AVAILABLE on an OPEN job, not DNC, with no active owner or duplicate application).",
    };
  }

  const nowIso = now.toISOString();
  const expiresAtIso = addDaysIso(now, ASSIGNMENT_DURATION_DAYS);
  const slaDeadlineIso = addHoursIso(now, FIRST_OUTREACH_SLA_HOURS);
  const trimmedReason = reasonNote.trim();

  const newAssignment: LeadAssignment = {
    id: createId("asg"),
    leadId: lead.id,
    jobId: lead.jobId,
    candidateId: lead.candidateId,
    partnerId: targetPartner.id,
    status: "ACTIVE",
    assignedAt: nowIso,
    firstActivityDeadlineAt: slaDeadlineIso,
    expiresAt: expiresAtIso,
    firstMeaningfulActivityAt: null,
    assignedByActorName: actorName,
    assignedByRole: "operations",
    reasonNote: trimmedReason || "Manual assignment by Operations",
  };

  const updatedLead: Lead = {
    ...lead,
    partnerId: targetPartner.id,
    status: "CLAIMED",
    closedReason: undefined,
    assignedAt: nowIso,
    assignmentExpiresAt: expiresAtIso,
    firstMeaningfulActivityAt: null,
    lastActivityAt: nowIso,
    lastActivitySummary: `Manually assigned to ${targetPartner.name} by Operations`,
    nextActionLabel: "Send initial outreach",
    updatedAt: nowIso,
    isActive: true,
  };

  const auditEvent: PartnerActivity = {
    id: createId("act"),
    leadId: lead.id,
    jobId: lead.jobId,
    candidateName: lead.candidateName,
    jobTitle: lead.jobTitle,
    clientName: lead.clientName,
    partnerId: targetPartner.id,
    actorName,
    actorRole: "operations",
    type: "lead_assigned",
    summary: `Operations assigned lead to ${targetPartner.name}`,
    detail: trimmedReason
      ? `7-day ownership & 24h SLA started. Note: ${trimmedReason}`
      : "7-calendar-day ownership & 24-hour first outreach SLA started.",
    previousValue: "AVAILABLE (Unassigned)",
    newValue: `CLAIMED (${targetPartner.name})`,
    reason: trimmedReason || "Manual assignment by Operations",
    timestamp: nowIso,
  };

  return {
    ok: true,
    message: `Assigned ${lead.candidateName} (${lead.jobTitle}) to ${targetPartner.name}.`,
    state: {
      ...state,
      leads: state.leads.map((l) => (l.id === lead.id ? updatedLead : l)),
      assignments: [...state.assignments, newAssignment],
      activities: [auditEvent, ...state.activities],
    },
  };
}

export function performOperationsReassignLead(
  state: OpsWorkspaceSlice,
  params: {
    leadId: string;
    targetPartnerId: string;
    reason: string;
    actorRole: UserRole;
    actorName?: string;
    now?: Date;
  },
): OpsWorkflowResult {
  const {
    leadId,
    targetPartnerId,
    reason,
    actorRole,
    actorName = DEFAULT_OPS_ACTOR_NAME,
    now = new Date(),
  } = params;

  if (actorRole !== "operations") {
    return {
      ok: false,
      error: "Unauthorized: Only Operations can reassign leads.",
    };
  }

  const trimmedReason = reason.trim();
  if (!trimmedReason) {
    return {
      ok: false,
      error: "A reassignment reason is mandatory.",
    };
  }

  const lead = state.leads.find((l) => l.id === leadId);
  if (!lead) return { ok: false, error: "Lead not found." };

  if (lead.status === "AVAILABLE" || lead.partnerId === null) {
    return {
      ok: false,
      error: "Unassigned leads cannot be reassigned; use Assign Lead instead.",
    };
  }
  if (lead.status === "SUBMITTED" || lead.status === "CLOSED") {
    return {
      ok: false,
      error: `Leads with status ${lead.status} cannot be reassigned.`,
    };
  }
  if (lead.partnerId === targetPartnerId) {
    return {
      ok: false,
      error: "Please select a different Talent Partner for reassignment.",
    };
  }

  const prevPartner = state.partners.find((p) => p.id === lead.partnerId);
  const targetPartner = state.partners.find((p) => p.id === targetPartnerId);
  if (!targetPartner) {
    return { ok: false, error: "Target Talent Partner not found." };
  }

  const candidate = state.candidates.find((c) => c.id === lead.candidateId);
  if (candidate?.doNotContact) {
    return {
      ok: false,
      error: "Cannot reassign a Do-Not-Contact candidate lead.",
    };
  }
  if (hasActiveCandidateJobApplication(state.applications, lead.candidateId, lead.jobId)) {
    return {
      ok: false,
      error: "An active application already exists for this candidate and job.",
    };
  }

  const nowIso = now.toISOString();
  const expiresAtIso = addDaysIso(now, ASSIGNMENT_DURATION_DAYS);
  const hadPriorMeaningfulActivity = lead.firstMeaningfulActivityAt !== null;
  const freshSlaDeadlineIso = hadPriorMeaningfulActivity
    ? (getFirstOutreachDeadline(lead)?.toISOString() ?? addHoursIso(now, FIRST_OUTREACH_SLA_HOURS))
    : addHoursIso(now, FIRST_OUTREACH_SLA_HOURS);

  // 1. Revoke ALL prior ACTIVE assignments for this lead (never leave 2 active owners)
  const updatedAssignments: LeadAssignment[] = state.assignments.map((asg) =>
    asg.leadId === lead.id && asg.status === "ACTIVE"
      ? {
          ...asg,
          status: "REVOKED" as AssignmentStatus,
          revokedAt: nowIso,
          reasonNote: trimmedReason,
        }
      : asg,
  );

  // 2. Create ONE fresh 7-day assignment for the target partner.
  // Per confirmed rule: fresh 24h SLA applies ONLY if meaningful activity was not already recorded.
  const newAssignment: LeadAssignment = {
    id: createId("asg"),
    leadId: lead.id,
    jobId: lead.jobId,
    candidateId: lead.candidateId,
    partnerId: targetPartner.id,
    status: "ACTIVE",
    assignedAt: nowIso,
    firstActivityDeadlineAt: freshSlaDeadlineIso,
    expiresAt: expiresAtIso,
    firstMeaningfulActivityAt: lead.firstMeaningfulActivityAt,
    assignedByActorName: actorName,
    assignedByRole: "operations",
    reasonNote: trimmedReason,
  };

  // 3. Cancel previous partner's open follow-ups while preserving history
  const updatedFollowUps: FollowUpRecord[] = state.followUps.map((fu) =>
    fu.leadId === lead.id &&
    fu.partnerId === lead.partnerId &&
    (fu.status === "DUE_TODAY" ||
      fu.status === "UPCOMING" ||
      fu.status === "OVERDUE")
      ? {
          ...fu,
          status: "CANCELLED" as const,
          cancelledAt: nowIso,
        }
      : fu,
  );

  // 4. Preserve lead lifecycle status (`CLAIMED`/`CONTACTED`/`INTERESTED`/`QUALIFIED`)!
  const updatedLead: Lead = {
    ...lead,
    partnerId: targetPartner.id,
    status: lead.status,
    assignedAt: nowIso,
    assignmentExpiresAt: expiresAtIso,
    firstMeaningfulActivityAt: lead.firstMeaningfulActivityAt,
    nextFollowUpAt: null,
    nextFollowUpNote: null,
    lastActivityAt: nowIso,
    lastActivitySummary: `Reassigned to ${targetPartner.name} (${LEAD_STATUS_META[lead.status].label} preserved): ${trimmedReason}`,
    updatedAt: nowIso,
    isActive: true,
  };

  const prevLabel = prevPartner?.name ?? lead.partnerId;
  const auditEvent: PartnerActivity = {
    id: createId("act"),
    leadId: lead.id,
    jobId: lead.jobId,
    candidateName: lead.candidateName,
    jobTitle: lead.jobTitle,
    clientName: lead.clientName,
    partnerId: targetPartner.id,
    actorName,
    actorRole: "operations",
    type: "lead_reassigned",
    summary: `Reassigned ${lead.candidateName} from ${prevLabel} to ${targetPartner.name}`,
    detail: `${LEAD_STATUS_META[lead.status].label} status preserved. ${
      hadPriorMeaningfulActivity
        ? "Prior meaningful activity carried forward (no duplicate 24h outreach penalty)."
        : "Fresh 24-hour first meaningful activity SLA started."
    } Open prior follow-ups cancelled.`,
    previousValue: `${prevLabel} (${lead.status})`,
    newValue: `${targetPartner.name} (${lead.status})`,
    reason: trimmedReason,
    timestamp: nowIso,
  };

  return {
    ok: true,
    message: `Reassigned ${lead.candidateName} to ${targetPartner.name} (status ${lead.status} preserved).`,
    state: {
      ...state,
      leads: state.leads.map((l) => (l.id === lead.id ? updatedLead : l)),
      assignments: [...updatedAssignments, newAssignment],
      followUps: updatedFollowUps,
      activities: [auditEvent, ...state.activities],
    },
  };
}

export function performOperationsReleaseLead(
  state: OpsWorkspaceSlice,
  params: {
    leadId: string;
    reason: string;
    actorRole: UserRole;
    actorName?: string;
    now?: Date;
  },
): OpsWorkflowResult {
  const {
    leadId,
    reason,
    actorRole,
    actorName = DEFAULT_OPS_ACTOR_NAME,
    now = new Date(),
  } = params;

  if (actorRole !== "operations") {
    return {
      ok: false,
      error: "Unauthorized: Only Operations can release partner assignments.",
    };
  }

  const trimmedReason = reason.trim();
  if (!trimmedReason) {
    return {
      ok: false,
      error: "Please provide a reason for releasing this assignment.",
    };
  }

  const lead = state.leads.find((l) => l.id === leadId);
  if (!lead) return { ok: false, error: "Lead not found." };
  if (lead.status === "AVAILABLE" || lead.partnerId === null) {
    return { ok: false, error: "Lead is already unassigned." };
  }
  if (lead.status === "SUBMITTED" || lead.status === "CLOSED") {
    return {
      ok: false,
      error: `Cannot release a ${lead.status} lead back to the pool.`,
    };
  }

  const prevPartner = state.partners.find((p) => p.id === lead.partnerId);
  const job = state.jobs.find((j) => j.id === lead.jobId);
  const candidate = state.candidates.find((c) => c.id === lead.candidateId);
  const canReturnToPool =
    job?.status === "OPEN" &&
    !candidate?.doNotContact &&
    !hasActiveCandidateJobApplication(state.applications, lead.candidateId, lead.jobId);

  const nowIso = now.toISOString();

  const updatedAssignments: LeadAssignment[] = state.assignments.map((asg) =>
    asg.leadId === lead.id && asg.status === "ACTIVE"
      ? {
          ...asg,
          status: "RELEASED" as AssignmentStatus,
          releasedAt: nowIso,
          reasonNote: trimmedReason,
        }
      : asg,
  );

  const updatedFollowUps: FollowUpRecord[] = state.followUps.map((fu) =>
    fu.leadId === lead.id &&
    (fu.status === "DUE_TODAY" ||
      fu.status === "UPCOMING" ||
      fu.status === "OVERDUE")
      ? {
          ...fu,
          status: "CANCELLED" as const,
          cancelledAt: nowIso,
        }
      : fu,
  );

  const updatedLead: Lead = {
    ...lead,
    partnerId: null,
    status: canReturnToPool ? "AVAILABLE" : "CLOSED",
    closedReason: canReturnToPool
      ? undefined
      : candidate?.doNotContact
        ? "DO_NOT_CONTACT"
        : job?.status !== "OPEN"
          ? "JOB_CLOSED"
          : "APPLIED_ELSEWHERE",
    assignedAt: null,
    assignmentExpiresAt: null,
    firstMeaningfulActivityAt: null,
    nextFollowUpAt: null,
    nextFollowUpNote: null,
    lastActivityAt: nowIso,
    lastActivitySummary: canReturnToPool
      ? `Operations released assignment back to pool: ${trimmedReason}`
      : `Operations released assignment & closed lead (${trimmedReason})`,
    nextActionLabel: canReturnToPool ? "Review & assign lead" : "Closed",
    updatedAt: nowIso,
    isActive: canReturnToPool,
  };

  const prevLabel = prevPartner?.name ?? lead.partnerId;
  const auditEvent: PartnerActivity = {
    id: createId("act"),
    leadId: lead.id,
    jobId: lead.jobId,
    candidateName: lead.candidateName,
    jobTitle: lead.jobTitle,
    clientName: lead.clientName,
    partnerId: lead.partnerId,
    actorName,
    actorRole: "operations",
    type: "assignment_released",
    summary: `Operations released assignment from ${prevLabel}`,
    detail: canReturnToPool
      ? "Lead returned to global available pool."
      : "Lead moved to CLOSED because role is unavailable or candidate ineligible.",
    previousValue: `${prevLabel} (${lead.status})`,
    newValue: updatedLead.status,
    reason: trimmedReason,
    timestamp: nowIso,
  };

  return {
    ok: true,
    message: canReturnToPool
      ? `Released ${lead.candidateName} back to the available pool.`
      : `Released assignment and closed ${lead.candidateName}.`,
    state: {
      ...state,
      leads: state.leads.map((l) => (l.id === lead.id ? updatedLead : l)),
      assignments: updatedAssignments,
      followUps: updatedFollowUps,
      activities: [auditEvent, ...state.activities],
    },
  };
}

export function performOperationsChangeJobStatus(
  state: OpsWorkspaceSlice,
  params: {
    jobId: string;
    nextStatus: JobStatus;
    reason: string;
    actorRole: UserRole;
    actorName?: string;
    now?: Date;
  },
): OpsWorkflowResult {
  const {
    jobId,
    nextStatus,
    reason,
    actorRole,
    actorName = DEFAULT_OPS_ACTOR_NAME,
    now = new Date(),
  } = params;

  if (actorRole !== "operations") {
    return {
      ok: false,
      error: "Unauthorized: Only Operations can change requisition status.",
    };
  }

  const job = state.jobs.find((j) => j.id === jobId);
  if (!job) return { ok: false, error: "Job not found." };
  if (job.status === nextStatus) {
    return { ok: false, error: `Job is already ${nextStatus}.` };
  }

  const trimmedReason = reason.trim();
  if (!trimmedReason) {
    return {
      ok: false,
      error: "Please enter a reason for changing the job status.",
    };
  }

  const nowIso = now.toISOString();
  const prevStatus = job.status;
  const updatedJob: Job = {
    ...job,
    status: nextStatus,
  };

  // NOTE per confirmed decisions:
  // - Do NOT destroy historical assignments or applications.
  // - Reopening PAUSED/CLOSED -> OPEN does NOT automatically reopen `JOB_CLOSED` leads.
  const auditEvent: PartnerActivity = {
    id: createId("act"),
    leadId: "",
    jobId: job.id,
    candidateName: "Job Requisition",
    jobTitle: job.title,
    clientName: job.companyName,
    partnerId: "",
    actorName,
    actorRole: "operations",
    type: "job_status_changed",
    summary: `Job status changed from ${prevStatus} to ${nextStatus}`,
    detail:
      nextStatus === "OPEN"
        ? "Requisition open for eligible claims and submissions. Any previously JOB_CLOSED leads remain closed."
        : nextStatus === "PAUSED"
          ? "New claims and submissions blocked; existing applications continue progressing."
          : "Requisition closed; new claims and submissions blocked while historical pipelines remain intact.",
    previousValue: prevStatus,
    newValue: nextStatus,
    reason: trimmedReason,
    timestamp: nowIso,
  };

  return {
    ok: true,
    message: `${job.title} status updated from ${prevStatus} to ${nextStatus}.`,
    state: {
      ...state,
      jobs: state.jobs.map((j) => (j.id === job.id ? updatedJob : j)),
      activities: [auditEvent, ...state.activities],
    },
  };
}

export interface OpsAuditFilterParams {
  searchQuery: string;
  eventType: "all" | PartnerActivityType;
  actorRole: "all" | UserRole;
  partnerId: string;
}

export const DEFAULT_OPS_AUDIT_FILTERS: OpsAuditFilterParams = {
  searchQuery: "",
  eventType: "all",
  actorRole: "all",
  partnerId: "all",
};

export function inferAuditActorRole(act: PartnerActivity): UserRole {
  if (act.actorRole) return act.actorRole;
  if (
    act.type === "lead_assigned" ||
    act.type === "lead_reassigned" ||
    act.type === "assignment_released" ||
    act.type === "job_status_changed" ||
    act.type === "ops_note_added" ||
    act.type === "application_stage_updated" ||
    act.actorName?.includes("Operations")
  ) {
    return "operations";
  }
  return "partner";
}

export function filterAndSortOpsAuditEvents(params: {
  activities: PartnerActivity[];
  filters: OpsAuditFilterParams;
}): PartnerActivity[] {
  const { activities, filters } = params;
  const q = filters.searchQuery.trim().toLowerCase();

  return activities
    .filter((act) => {
      if (filters.eventType !== "all" && act.type !== filters.eventType) {
        return false;
      }
      const role = inferAuditActorRole(act);
      if (filters.actorRole !== "all" && role !== filters.actorRole) {
        return false;
      }
      if (filters.partnerId !== "all" && act.partnerId !== filters.partnerId) {
        return false;
      }
      if (!q) return true;
      return (
        act.summary.toLowerCase().includes(q) ||
        act.detail.toLowerCase().includes(q) ||
        act.candidateName.toLowerCase().includes(q) ||
        act.jobTitle.toLowerCase().includes(q) ||
        act.clientName.toLowerCase().includes(q) ||
        (act.actorName?.toLowerCase().includes(q) ?? false) ||
        (act.reason?.toLowerCase().includes(q) ?? false)
      );
    })
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );
}

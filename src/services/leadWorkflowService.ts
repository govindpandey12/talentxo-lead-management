import {
  hasActiveCandidateJobApplication,
  isTerminalApplicationStage,
} from "@/services/applicationService";
import type {
  ApplicationRecord,
  ApplicationStageEvent,
  AssignmentStatus,
  CandidatePrivateContact,
  CandidateProfile,
  FollowUpRecord,
  Job,
  Lead,
  LeadAssignment,
  LeadClosedReason,
  LeadStatus,
  PartnerActivity,
} from "@/types";

export const ASSIGNMENT_DURATION_DAYS = 7;
export const FIRST_ACTIVITY_SLA_HOURS = 24;

export const ALLOWED_STATUS_TRANSITIONS: Record<LeadStatus, LeadStatus[]> = {
  AVAILABLE: [],
  CLAIMED: ["CONTACTED", "CLOSED"],
  CONTACTED: ["INTERESTED", "QUALIFIED", "CLOSED"],
  INTERESTED: ["QUALIFIED", "CLOSED"],
  QUALIFIED: ["CLOSED"],
  SUBMITTED: ["CLOSED"],
  CLOSED: [],
};

export const CLOSED_REASON_META: Record<
  LeadClosedReason,
  { label: string; description: string }
> = {
  NOT_INTERESTED: {
    label: "Not Interested",
    description: "Candidate declined interest in the opportunity.",
  },
  NOT_QUALIFIED: {
    label: "Not Qualified",
    description: "Candidate profile did not meet mandatory role requirements.",
  },
  UNREACHABLE: {
    label: "Unreachable",
    description: "No response after repeated outreach attempts across channels.",
  },
  JOB_CLOSED: {
    label: "Job Closed",
    description: "Target requisition was closed before submission.",
  },
  APPLIED_ELSEWHERE: {
    label: "Applied Elsewhere",
    description: "Candidate already in active process or accepted another offer.",
  },
  DO_NOT_CONTACT: {
    label: "Do Not Contact",
    description: "Candidate opted out of future outreach.",
  },
};

export const ASSIGNMENT_STATUS_META: Record<
  AssignmentStatus,
  { label: string; badgeClass: string }
> = {
  ACTIVE: {
    label: "Active Ownership",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  RELEASED: {
    label: "Released",
    badgeClass: "border-slate-200 bg-slate-100 text-slate-700",
  },
  EXPIRED: {
    label: "Expired",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
  },
  REVOKED: {
    label: "Revoked",
    badgeClass: "border-rose-200 bg-rose-50 text-rose-700",
  },
  COMPLETED: {
    label: "Completed",
    badgeClass: "border-blue-200 bg-blue-50 text-blue-700",
  },
};

export type PreviewEligibilityCategory =
  | "available"
  | "assigned_self"
  | "assigned_other"
  | "duplicate_application"
  | "do_not_contact"
  | "job_unavailable"
  | "closed";

export interface ClaimEligibilityResult {
  canClaim: boolean;
  category: PreviewEligibilityCategory;
  statusTitle: string;
  statusDetail: string;
  requiresReconfirmationWarning: boolean;
}

export interface WorkspaceMutationState {
  jobs: Job[];
  candidates: CandidateProfile[];
  leads: Lead[];
  assignments: LeadAssignment[];
  applications: ApplicationRecord[];
  activities: PartnerActivity[];
  followUps?: FollowUpRecord[];
}

export type WorkflowResult =
  | { ok: true; state: WorkspaceMutationState; message: string }
  | { ok: false; error: string };

export function canViewCandidateContact(
  lead: Lead,
  partnerId: string,
): boolean {
  return lead.partnerId === partnerId && lead.status !== "AVAILABLE";
}

export function getVisibleCandidateContact(
  candidate: CandidateProfile | undefined,
  lead: Lead,
  partnerId: string,
): CandidatePrivateContact | null {
  if (!candidate || !canViewCandidateContact(lead, partnerId)) {
    return null;
  }
  return candidate.privateContact;
}

export function getActiveAssignmentForLead(
  assignments: LeadAssignment[],
  leadId: string,
): LeadAssignment | undefined {
  return assignments.find(
    (asg) => asg.leadId === leadId && asg.status === "ACTIVE",
  );
}

export function getLatestAssignmentForLead(
  assignments: LeadAssignment[],
  leadId: string,
): LeadAssignment | undefined {
  const matching = assignments
    .filter((asg) => asg.leadId === leadId)
    .sort(
      (a, b) =>
        new Date(b.assignedAt).getTime() - new Date(a.assignedAt).getTime(),
    );
  return matching[0];
}

export function hasDuplicateActiveApplication(
  applications: ApplicationRecord[],
  candidateId: string,
  jobId: string,
): boolean {
  return hasActiveCandidateJobApplication(applications, candidateId, jobId);
}

export function evaluateLeadClaimEligibility(params: {
  lead: Lead;
  job: Job | undefined;
  candidate: CandidateProfile | undefined;
  assignments: LeadAssignment[];
  applications: ApplicationRecord[];
  currentPartnerId: string;
  partnerNames?: Record<string, string>;
}): ClaimEligibilityResult {
  const {
    lead,
    job,
    candidate,
    assignments,
    applications,
    currentPartnerId,
    partnerNames = {},
  } = params;

  const requiresReconfirmationWarning = Boolean(
    candidate?.requiresReconfirmation,
  );

  if (
    candidate?.doNotContact ||
    lead.closedReason === "DO_NOT_CONTACT"
  ) {
    return {
      canClaim: false,
      category: "do_not_contact",
      statusTitle: "Candidate Opted Out (Do Not Contact)",
      statusDetail:
        "This candidate opted out of recruitment outreach and cannot be claimed.",
      requiresReconfirmationWarning,
    };
  }

  if (lead.status === "CLOSED" || !lead.isActive) {
    return {
      canClaim: false,
      category: "closed",
      statusTitle: "Lead Closed",
      statusDetail: lead.closedReason
        ? `Closed reason: ${CLOSED_REASON_META[lead.closedReason].label}.`
        : "This lead is closed and no longer eligible for claiming.",
      requiresReconfirmationWarning,
    };
  }

  if (lead.partnerId === currentPartnerId) {
    return {
      canClaim: false,
      category: "assigned_self",
      statusTitle: "Assigned to You",
      statusDetail:
        "You currently own this lead. Open the Lead Workspace to manage outreach and progression.",
      requiresReconfirmationWarning,
    };
  }

  const activeAssignment = getActiveAssignmentForLead(assignments, lead.id);
  if (
    (lead.partnerId !== null && lead.partnerId !== currentPartnerId) ||
    (activeAssignment && activeAssignment.partnerId !== currentPartnerId)
  ) {
    const ownerId = lead.partnerId ?? activeAssignment?.partnerId ?? "";
    const ownerName = partnerNames[ownerId] ?? "another Talent Partner";
    return {
      canClaim: false,
      category: "assigned_other",
      statusTitle: `Already Assigned to ${ownerName}`,
      statusDetail:
        "Only one active Talent Partner can own a candidate-job lead at a time.",
      requiresReconfirmationWarning,
    };
  }

  if (hasDuplicateActiveApplication(applications, lead.candidateId, lead.jobId)) {
    return {
      canClaim: false,
      category: "duplicate_application",
      statusTitle: "Already Applied for This Job",
      statusDetail:
        "An active application already exists for this candidate and job pair.",
      requiresReconfirmationWarning,
    };
  }

  if (!job || job.status !== "OPEN") {
    return {
      canClaim: false,
      category: "job_unavailable",
      statusTitle: job ? `Job is ${job.status}` : "Job Unavailable",
      statusDetail:
        job?.status === "PAUSED"
          ? "Only OPEN jobs allow new lead claims. This role is currently PAUSED."
          : "Only OPEN jobs allow new lead claims. This role is CLOSED.",
      requiresReconfirmationWarning,
    };
  }

  if (lead.status !== "AVAILABLE") {
    return {
      canClaim: false,
      category: "assigned_other",
      statusTitle: "Lead Unavailable",
      statusDetail: "Only AVAILABLE leads can be claimed.",
      requiresReconfirmationWarning,
    };
  }

  return {
    canClaim: true,
    category: "available",
    statusTitle: "Available to Claim",
    statusDetail: requiresReconfirmationWarning
      ? "Available for a 7-day ownership window. Profile details require reconfirmation during first outreach."
      : "Eligible for immediate claim with a 7-calendar-day ownership window and 24-hour first activity SLA.",
    requiresReconfirmationWarning,
  };
}

export function isLeadEligibleForAvailablePool(params: {
  lead: Lead;
  job: Job | undefined;
  candidate: CandidateProfile | undefined;
  assignments: LeadAssignment[];
  applications: ApplicationRecord[];
  currentPartnerId: string;
}): boolean {
  return evaluateLeadClaimEligibility(params).canClaim;
}

/**
 * Role-independent global eligibility check for Operations metrics & assignment workflows.
 * Mirrors the exact pool rules without relying on a synthetic empty partnerId.
 */
export function isLeadGloballyEligibleForAssignment(params: {
  lead: Lead;
  job: Job | undefined;
  candidate: CandidateProfile | undefined;
  assignments: LeadAssignment[];
  applications: ApplicationRecord[];
}): boolean {
  const { lead, job, candidate, assignments, applications } = params;
  if (candidate?.doNotContact || lead.closedReason === "DO_NOT_CONTACT") {
    return false;
  }
  if (lead.status !== "AVAILABLE" || !lead.isActive) {
    return false;
  }
  if (lead.partnerId !== null || getActiveAssignmentForLead(assignments, lead.id)) {
    return false;
  }
  if (hasDuplicateActiveApplication(applications, lead.candidateId, lead.jobId)) {
    return false;
  }
  return Boolean(job && job.status === "OPEN");
}

export function isLeadActivelyAssignedToPartner(params: {
  lead: Lead;
  assignments: LeadAssignment[];
  partnerId: string;
}): boolean {
  const { lead, assignments, partnerId } = params;
  if (
    !lead.isActive ||
    lead.partnerId !== partnerId ||
    lead.status === "AVAILABLE" ||
    lead.status === "CLOSED"
  ) {
    return false;
  }

  const activeAssignment = getActiveAssignmentForLead(assignments, lead.id);
  if (activeAssignment) {
    return activeAssignment.partnerId === partnerId;
  }

  return assignments.some(
    (asg) =>
      asg.leadId === lead.id &&
      asg.partnerId === partnerId &&
      asg.status === "COMPLETED",
  );
}

function addHoursIso(base: Date, hours: number): string {
  return new Date(base.getTime() + hours * 60 * 60 * 1000).toISOString();
}

function addDaysIso(base: Date, days: number): string {
  return addHoursIso(base, days * 24);
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function performClaimLead(
  state: WorkspaceMutationState,
  params: {
    leadId: string;
    partnerId: string;
    partnerNames?: Record<string, string>;
    now?: Date;
  },
): WorkflowResult {
  const { leadId, partnerId, partnerNames, now = new Date() } = params;
  const lead = state.leads.find((item) => item.id === leadId);
  if (!lead) {
    return { ok: false, error: "Lead not found." };
  }

  const job = state.jobs.find((item) => item.id === lead.jobId);
  const candidate = state.candidates.find((item) => item.id === lead.candidateId);

  const eligibility = evaluateLeadClaimEligibility({
    lead,
    job,
    candidate,
    assignments: state.assignments,
    applications: state.applications,
    currentPartnerId: partnerId,
    partnerNames,
  });

  if (!eligibility.canClaim) {
    return { ok: false, error: eligibility.statusDetail };
  }

  const nowIso = now.toISOString();
  const expiresAtIso = addDaysIso(now, ASSIGNMENT_DURATION_DAYS);
  const slaDeadlineIso = addHoursIso(now, FIRST_ACTIVITY_SLA_HOURS);

  const ownerName = partnerNames?.[partnerId] ?? "Talent Partner";
  const newAssignment: LeadAssignment = {
    id: createId("asg"),
    leadId: lead.id,
    jobId: lead.jobId,
    candidateId: lead.candidateId,
    partnerId,
    status: "ACTIVE",
    assignedAt: nowIso,
    firstActivityDeadlineAt: slaDeadlineIso,
    expiresAt: expiresAtIso,
    firstMeaningfulActivityAt: null,
    assignedByActorName: ownerName,
    assignedByRole: "partner",
  };

  const updatedLead: Lead = {
    ...lead,
    partnerId,
    status: "CLAIMED",
    closedReason: undefined,
    assignedAt: nowIso,
    assignmentExpiresAt: expiresAtIso,
    firstMeaningfulActivityAt: null,
    lastActivityAt: nowIso,
    lastActivitySummary:
      "Lead claimed for 7-day ownership; 24h first outreach SLA started",
    nextActionLabel: "Send initial outreach",
    updatedAt: nowIso,
    isActive: true,
  };

  const newActivity: PartnerActivity = {
    id: createId("act"),
    leadId: lead.id,
    jobId: lead.jobId,
    candidateName: lead.candidateName,
    jobTitle: lead.jobTitle,
    clientName: lead.clientName,
    partnerId,
    actorName: ownerName,
    actorRole: "partner",
    type: "lead_claimed",
    summary: `Claimed lead for ${lead.jobTitle}`,
    detail:
      "7-calendar-day ownership started. First meaningful activity due within 24 hours.",
    previousValue: "AVAILABLE",
    newValue: `CLAIMED (${ownerName})`,
    timestamp: nowIso,
  };

  return {
    ok: true,
    message: `${lead.candidateName} claimed for ${lead.jobTitle}.`,
    state: {
      ...state,
      leads: state.leads.map((item) => (item.id === lead.id ? updatedLead : item)),
      assignments: [...state.assignments, newAssignment],
      activities: [newActivity, ...state.activities],
    },
  };
}

export function performLogOutreach(
  state: WorkspaceMutationState,
  params: {
    leadId: string;
    partnerId: string;
    channel: "Email" | "LinkedIn" | "Phone";
    summary: string;
    now?: Date;
  },
): WorkflowResult {
  const { leadId, partnerId, channel, summary, now = new Date() } = params;
  const trimmedSummary = summary.trim();
  if (!trimmedSummary) {
    return {
      ok: false,
      error: "Please enter outreach details to record a meaningful activity.",
    };
  }

  const lead = state.leads.find((item) => item.id === leadId);
  if (!lead) return { ok: false, error: "Lead not found." };
  if (lead.partnerId !== partnerId) {
    return { ok: false, error: "Only the assigned partner can log outreach." };
  }
  if (lead.status === "CLOSED") {
    return { ok: false, error: "Cannot log outreach on a closed lead." };
  }

  const nowIso = now.toISOString();
  const nextStatus: LeadStatus =
    lead.status === "CLAIMED" ? "CONTACTED" : lead.status;
  const firstMeaningfulAt = lead.firstMeaningfulActivityAt ?? nowIso;

  const updatedLead: Lead = {
    ...lead,
    status: nextStatus,
    firstMeaningfulActivityAt: firstMeaningfulAt,
    lastActivityAt: nowIso,
    lastActivitySummary: `${channel} outreach: ${trimmedSummary}`,
    nextActionLabel:
      nextStatus === "CONTACTED" ? "Await or log response" : lead.nextActionLabel,
    updatedAt: nowIso,
  };

  const updatedAssignments = state.assignments.map((asg) =>
    asg.leadId === lead.id && asg.status === "ACTIVE"
      ? {
          ...asg,
          firstMeaningfulActivityAt: asg.firstMeaningfulActivityAt ?? nowIso,
        }
      : asg,
  );

  const newActivity: PartnerActivity = {
    id: createId("act"),
    leadId: lead.id,
    candidateName: lead.candidateName,
    jobTitle: lead.jobTitle,
    clientName: lead.clientName,
    partnerId,
    type: "outreach",
    summary: `Logged ${channel} outreach`,
    detail: trimmedSummary,
    timestamp: nowIso,
  };

  return {
    ok: true,
    message: `${channel} outreach logged.`,
    state: {
      ...state,
      leads: state.leads.map((item) => (item.id === lead.id ? updatedLead : item)),
      assignments: updatedAssignments,
      activities: [newActivity, ...state.activities],
    },
  };
}

export function performRecordCandidateResponse(
  state: WorkspaceMutationState,
  params: {
    leadId: string;
    partnerId: string;
    outcome: "interested" | "neutral" | "needs_follow_up";
    summary: string;
    now?: Date;
  },
): WorkflowResult {
  const { leadId, partnerId, outcome, summary, now = new Date() } = params;
  const trimmedSummary = summary.trim();
  if (!trimmedSummary) {
    return { ok: false, error: "Please enter candidate response notes." };
  }

  const lead = state.leads.find((item) => item.id === leadId);
  if (!lead) return { ok: false, error: "Lead not found." };
  if (lead.partnerId !== partnerId) {
    return {
      ok: false,
      error: "Only the assigned partner can record candidate responses.",
    };
  }
  if (lead.status === "CLOSED") {
    return { ok: false, error: "Cannot record a response on a closed lead." };
  }

  const nowIso = now.toISOString();
  let nextStatus: LeadStatus = lead.status;
  if (outcome === "interested" && (lead.status === "CLAIMED" || lead.status === "CONTACTED")) {
    nextStatus = "INTERESTED";
  } else if (lead.status === "CLAIMED") {
    nextStatus = "CONTACTED";
  }

  const updatedLead: Lead = {
    ...lead,
    status: nextStatus,
    firstMeaningfulActivityAt: lead.firstMeaningfulActivityAt ?? nowIso,
    lastActivityAt: nowIso,
    lastActivitySummary: `Candidate response: ${trimmedSummary}`,
    nextActionLabel:
      nextStatus === "INTERESTED" ? "Qualify candidate" : "Follow up with candidate",
    updatedAt: nowIso,
  };

  const updatedAssignments = state.assignments.map((asg) =>
    asg.leadId === lead.id && asg.status === "ACTIVE"
      ? {
          ...asg,
          firstMeaningfulActivityAt: asg.firstMeaningfulActivityAt ?? nowIso,
        }
      : asg,
  );

  const newActivity: PartnerActivity = {
    id: createId("act"),
    leadId: lead.id,
    candidateName: lead.candidateName,
    jobTitle: lead.jobTitle,
    clientName: lead.clientName,
    partnerId,
    type: "candidate_response",
    summary:
      outcome === "interested"
        ? "Candidate expressed interest"
        : "Recorded candidate response",
    detail: trimmedSummary,
    timestamp: nowIso,
  };

  return {
    ok: true,
    message: "Candidate response recorded.",
    state: {
      ...state,
      leads: state.leads.map((item) => (item.id === lead.id ? updatedLead : item)),
      assignments: updatedAssignments,
      activities: [newActivity, ...state.activities],
    },
  };
}

export function performScheduleFollowUp(
  state: WorkspaceMutationState,
  params: {
    leadId: string;
    partnerId: string;
    followUpIso: string;
    note: string;
    now?: Date;
  },
): WorkflowResult {
  const { leadId, partnerId, followUpIso, note, now = new Date() } = params;
  const trimmedNote = note.trim();
  const parsedDate = new Date(followUpIso);
  if (Number.isNaN(parsedDate.getTime())) {
    return { ok: false, error: "Please choose a valid follow-up date and time." };
  }
  if (!trimmedNote) {
    return { ok: false, error: "Please provide a brief follow-up agenda." };
  }

  const lead = state.leads.find((item) => item.id === leadId);
  if (!lead) return { ok: false, error: "Lead not found." };
  if (lead.partnerId !== partnerId) {
    return { ok: false, error: "Only the assigned partner can schedule follow-ups." };
  }
  if (lead.status === "CLOSED") {
    return { ok: false, error: "Cannot schedule a follow-up on a closed lead." };
  }

  const nowIso = now.toISOString();
  const updatedLead: Lead = {
    ...lead,
    nextFollowUpAt: parsedDate.toISOString(),
    nextFollowUpNote: trimmedNote,
    nextActionLabel: "Hold scheduled follow-up",
    updatedAt: nowIso,
  };

  const formattedWhen = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsedDate);

  const newActivity: PartnerActivity = {
    id: createId("act"),
    leadId: lead.id,
    candidateName: lead.candidateName,
    jobTitle: lead.jobTitle,
    clientName: lead.clientName,
    partnerId,
    type: "follow_up_scheduled",
    summary: `Scheduled follow-up for ${formattedWhen}`,
    detail: trimmedNote,
    timestamp: nowIso,
  };

  const newFollowUp: FollowUpRecord = {
    id: createId("fu"),
    leadId: lead.id,
    partnerId,
    candidateName: lead.candidateName,
    jobTitle: lead.jobTitle,
    clientName: lead.clientName,
    scheduledAt: parsedDate.toISOString(),
    note: trimmedNote,
    status:
      parsedDate.toDateString() === now.toDateString()
        ? "DUE_TODAY"
        : parsedDate.getTime() < now.getTime()
          ? "OVERDUE"
          : "UPCOMING",
  };

  return {
    ok: true,
    message: `Follow-up scheduled for ${formattedWhen}.`,
    state: {
      ...state,
      leads: state.leads.map((item) => (item.id === lead.id ? updatedLead : item)),
      activities: [newActivity, ...state.activities],
      followUps: state.followUps
        ? [newFollowUp, ...state.followUps]
        : [newFollowUp],
    },
  };
}

export function performUpdateLeadStatus(
  state: WorkspaceMutationState,
  params: {
    leadId: string;
    partnerId: string;
    nextStatus: LeadStatus;
    note?: string;
    closedReason?: LeadClosedReason;
    now?: Date;
  },
): WorkflowResult {
  const { leadId, partnerId, nextStatus, note = "", closedReason, now = new Date() } = params;
  const lead = state.leads.find((item) => item.id === leadId);
  if (!lead) return { ok: false, error: "Lead not found." };
  if (lead.partnerId !== partnerId) {
    return { ok: false, error: "Only the assigned partner can update status." };
  }

  if (nextStatus === "SUBMITTED") {
    return {
      ok: false,
      error:
        "Use the Submit Application workflow on a QUALIFIED lead to create an application.",
    };
  }

  const allowed = ALLOWED_STATUS_TRANSITIONS[lead.status];
  if (!allowed.includes(nextStatus)) {
    return {
      ok: false,
      error: `Invalid transition from ${lead.status} to ${nextStatus}.`,
    };
  }

  if (nextStatus !== "CLOSED" && lead.firstMeaningfulActivityAt === null) {
    return {
      ok: false,
      error:
        "Log meaningful outreach or a candidate response before advancing lead status.",
    };
  }

  if (nextStatus === "CLOSED" && !closedReason) {
    return {
      ok: false,
      error: "A valid closed reason is required when closing a lead.",
    };
  }

  const nowIso = now.toISOString();
  const trimmedNote = note.trim();

  if (nextStatus === "CLOSED" && closedReason) {
    const reasonMeta = CLOSED_REASON_META[closedReason];
    const isDnc = closedReason === "DO_NOT_CONTACT";
    const updatedLead: Lead = {
      ...lead,
      status: "CLOSED",
      closedReason,
      availabilityWarning: isDnc
        ? "Candidate opted out of outreach (Do Not Contact)."
        : lead.availabilityWarning,
      nextFollowUpAt: null,
      nextFollowUpNote: null,
      lastActivityAt: nowIso,
      lastActivitySummary: trimmedNote
        ? `Closed (${reasonMeta.label}): ${trimmedNote}`
        : `Closed: ${reasonMeta.label}`,
      nextActionLabel: "Closed",
      updatedAt: nowIso,
      isActive: false,
    };

    const updatedCandidates = isDnc
      ? state.candidates.map((cand) =>
          cand.id === lead.candidateId ? { ...cand, doNotContact: true } : cand,
        )
      : state.candidates;

    const updatedAssignments = state.assignments.map((asg) =>
      asg.leadId === lead.id && asg.status === "ACTIVE"
        ? {
            ...asg,
            status: (isDnc ? "REVOKED" : "COMPLETED") as AssignmentStatus,
            completedAt: nowIso,
          }
        : asg,
    );

    // Keep any linked active ApplicationRecord synchronized if a submitted lead is closed.
    const updatedApplications = state.applications.map((app) => {
      if (app.leadId !== lead.id || isTerminalApplicationStage(app.stage)) {
        return app;
      }
      const withdrawEvent: ApplicationStageEvent = {
        id: createId("sh"),
        fromStage: app.stage,
        toStage: "WITHDRAWN",
        actorId: partnerId,
        actorName: "Partner Lead Closure",
        actorRole: "partner",
        note: trimmedNote
          ? `Lead closed (${reasonMeta.label}): ${trimmedNote}`
          : `Lead closed (${reasonMeta.label})`,
        timestamp: nowIso,
      };
      return {
        ...app,
        stage: "WITHDRAWN" as const,
        inProgress: false,
        terminalOutcome: "WITHDRAWN" as const,
        terminalReason: trimmedNote || reasonMeta.description,
        closedAt: nowIso,
        updatedAt: nowIso,
        nextStepNote: "Application withdrawn following lead closure.",
        stageHistory: [...app.stageHistory, withdrawEvent],
      };
    });

    const newActivity: PartnerActivity = {
      id: createId("act"),
      leadId: lead.id,
      candidateName: lead.candidateName,
      jobTitle: lead.jobTitle,
      clientName: lead.clientName,
      partnerId,
      type: "lead_closed",
      summary: `Closed lead (${reasonMeta.label})`,
      detail: trimmedNote || reasonMeta.description,
      timestamp: nowIso,
    };

    const updatedFollowUps = state.followUps
      ? state.followUps.map((fu) =>
          fu.leadId === lead.id &&
          (fu.status === "DUE_TODAY" ||
            fu.status === "UPCOMING" ||
            fu.status === "OVERDUE")
            ? { ...fu, status: "CANCELLED" as const, cancelledAt: nowIso }
            : fu,
        )
      : undefined;

    return {
      ok: true,
      message: `Lead closed as ${reasonMeta.label}.`,
      state: {
        ...state,
        candidates: updatedCandidates,
        leads: state.leads.map((item) => (item.id === lead.id ? updatedLead : item)),
        assignments: updatedAssignments,
        applications: updatedApplications,
        activities: [newActivity, ...state.activities],
        followUps: updatedFollowUps,
      },
    };
  }

  const nextActionByStatus: Record<LeadStatus, string> = {
    AVAILABLE: "Review & claim lead",
    CLAIMED: "Send initial outreach",
    CONTACTED: "Await or log response",
    INTERESTED: "Qualify candidate",
    QUALIFIED: "Submit application",
    SUBMITTED: "Track client review",
    CLOSED: "Closed",
  };

  const updatedLead: Lead = {
    ...lead,
    status: nextStatus,
    lastActivityAt: nowIso,
    lastActivitySummary: trimmedNote
      ? `Status moved to ${nextStatus}: ${trimmedNote}`
      : `Status updated to ${nextStatus}`,
    nextActionLabel: nextActionByStatus[nextStatus],
    updatedAt: nowIso,
  };

  const activityType =
    nextStatus === "QUALIFIED" ? "qualification" : "status_change";

  const newActivity: PartnerActivity = {
    id: createId("act"),
    leadId: lead.id,
    candidateName: lead.candidateName,
    jobTitle: lead.jobTitle,
    clientName: lead.clientName,
    partnerId,
    type: activityType,
    summary:
      nextStatus === "QUALIFIED"
        ? `Qualified candidate for ${lead.jobTitle}`
        : `Moved lead status from ${lead.status} to ${nextStatus}`,
    detail: trimmedNote || `Lead transitioned to ${nextStatus}.`,
    timestamp: nowIso,
  };

  return {
    ok: true,
    message: `Lead status updated to ${nextStatus}.`,
    state: {
      ...state,
      leads: state.leads.map((item) => (item.id === lead.id ? updatedLead : item)),
      activities: [newActivity, ...state.activities],
    },
  };
}

export function performReleaseLead(
  state: WorkspaceMutationState,
  params: {
    leadId: string;
    partnerId: string;
    reasonNote?: string;
    now?: Date;
  },
): WorkflowResult {
  const { leadId, partnerId, reasonNote = "", now = new Date() } = params;
  const lead = state.leads.find((item) => item.id === leadId);
  if (!lead) return { ok: false, error: "Lead not found." };
  if (lead.partnerId !== partnerId) {
    return { ok: false, error: "Only the assigned partner can release this lead." };
  }
  if (lead.status === "SUBMITTED" || lead.status === "CLOSED") {
    return {
      ok: false,
      error: "Submitted or closed leads cannot be released back to the pool.",
    };
  }

  const job = state.jobs.find((j) => j.id === lead.jobId);
  const candidate = state.candidates.find((c) => c.id === lead.candidateId);
  const canReturnToPool =
    job?.status === "OPEN" && !candidate?.doNotContact;

  const nowIso = now.toISOString();
  const trimmedReason = reasonNote.trim();

  const updatedLead: Lead = {
    ...lead,
    partnerId: null,
    status: canReturnToPool ? "AVAILABLE" : "CLOSED",
    closedReason: canReturnToPool ? undefined : "JOB_CLOSED",
    assignedAt: null,
    assignmentExpiresAt: null,
    firstMeaningfulActivityAt: null,
    nextFollowUpAt: null,
    nextFollowUpNote: null,
    lastActivityAt: nowIso,
    lastActivitySummary: canReturnToPool
      ? trimmedReason
        ? `Released back to pool: ${trimmedReason}`
        : "Released by partner; returned to available pool"
      : "Released while job unavailable; closed",
    nextActionLabel: canReturnToPool ? "Review & claim lead" : "Closed",
    updatedAt: nowIso,
    isActive: canReturnToPool,
  };

  const updatedAssignments = state.assignments.map((asg) =>
    asg.leadId === lead.id && asg.status === "ACTIVE"
      ? {
          ...asg,
          status: "RELEASED" as AssignmentStatus,
          releasedAt: nowIso,
        }
      : asg,
  );

  const newActivity: PartnerActivity = {
    id: createId("act"),
    leadId: lead.id,
    candidateName: lead.candidateName,
    jobTitle: lead.jobTitle,
    clientName: lead.clientName,
    partnerId,
    type: "lead_released",
    summary: canReturnToPool
      ? "Released lead back to available pool"
      : "Released lead (job closed)",
    detail:
      trimmedReason ||
      "Partner voluntarily released ownership of this lead.",
    timestamp: nowIso,
  };

  return {
    ok: true,
    message: canReturnToPool
      ? `${lead.candidateName} released back to the available leads pool.`
      : `${lead.candidateName} released.`,
    state: {
      ...state,
      leads: state.leads.map((item) => (item.id === lead.id ? updatedLead : item)),
      assignments: updatedAssignments,
      activities: [newActivity, ...state.activities],
    },
  };
}

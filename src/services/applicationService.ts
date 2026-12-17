import type {
  ApplicationNote,
  ApplicationRecord,
  ApplicationStage,
  ApplicationStageEvent,
  AssignmentStatus,
  CandidateProfile,
  Job,
  Lead,
  LeadAssignment,
  PartnerActivity,
  TerminalApplicationOutcome,
  UserRole,
} from "@/types";

export const TERMINAL_APPLICATION_STAGES: readonly TerminalApplicationOutcome[] =
  ["HIRED", "REJECTED", "WITHDRAWN"] as const;

export const PROGRESSION_STAGE_ORDER: readonly ApplicationStage[] = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "INTERVIEW",
  "OFFER",
  "HIRED",
] as const;

export const ALLOWED_APPLICATION_STAGE_TRANSITIONS: Record<
  ApplicationStage,
  ApplicationStage[]
> = {
  SUBMITTED: ["UNDER_REVIEW", "REJECTED", "WITHDRAWN"],
  UNDER_REVIEW: ["INTERVIEW", "REJECTED", "WITHDRAWN"],
  INTERVIEW: ["OFFER", "REJECTED", "WITHDRAWN"],
  OFFER: ["HIRED", "REJECTED", "WITHDRAWN"],
  HIRED: [],
  REJECTED: [],
  WITHDRAWN: [],
};

export const APPLICATION_STAGE_META: Record<
  ApplicationStage,
  {
    label: string;
    description: string;
    badgeClass: string;
    isTerminal: boolean;
    defaultNextStep: string;
  }
> = {
  SUBMITTED: {
    label: "Submitted",
    description: "Application dossier submitted and queued for Operations review.",
    badgeClass: "border-blue-200 bg-blue-50 text-blue-700",
    isTerminal: false,
    defaultNextStep:
      "TalentXO Operations will review and forward your candidate packet to the client.",
  },
  UNDER_REVIEW: {
    label: "Under Review",
    description: "Client hiring team is reviewing the submitted candidate profile.",
    badgeClass: "border-indigo-200 bg-indigo-50 text-indigo-700",
    isTerminal: false,
    defaultNextStep:
      "Await shortlist feedback from client hiring manager via Operations.",
  },
  INTERVIEW: {
    label: "Interview",
    description: "Candidate is actively interviewing with the client team.",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
    isTerminal: false,
    defaultNextStep:
      "Support candidate preparation while Operations coordinates interview rounds.",
  },
  OFFER: {
    label: "Offer",
    description: "Candidate is in final offer discussion and alignment.",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
    isTerminal: false,
    defaultNextStep:
      "Coordinate candidate availability and final compensation expectations.",
  },
  HIRED: {
    label: "Hired",
    description: "Candidate accepted the offer and placement is finalized.",
    badgeClass: "border-emerald-300 bg-emerald-100 text-emerald-800",
    isTerminal: true,
    defaultNextStep: "Placement completed.",
  },
  REJECTED: {
    label: "Rejected",
    description: "Client decided not to move forward with this application.",
    badgeClass: "border-rose-200 bg-rose-50 text-rose-700",
    isTerminal: true,
    defaultNextStep: "Application closed by client decision.",
  },
  WITHDRAWN: {
    label: "Withdrawn",
    description: "Application was withdrawn prior to completion.",
    badgeClass: "border-slate-200 bg-slate-100 text-slate-700",
    isTerminal: true,
    defaultNextStep: "Application withdrawn.",
  },
};

export function isTerminalApplicationStage(stage: ApplicationStage): boolean {
  return (TERMINAL_APPLICATION_STAGES as readonly string[]).includes(stage);
}

export function normalizeApplicationStage(
  rawStage: string,
  inProgress?: boolean,
): ApplicationStage {
  switch (rawStage) {
    case "submitted":
    case "SUBMITTED":
      return "SUBMITTED";
    case "client_review":
    case "UNDER_REVIEW":
      return "UNDER_REVIEW";
    case "interview_scheduled":
    case "INTERVIEW":
      return "INTERVIEW";
    case "offer_stage":
    case "OFFER":
      return inProgress === false ? "HIRED" : "OFFER";
    case "HIRED":
      return "HIRED";
    case "REJECTED":
      return "REJECTED";
    case "WITHDRAWN":
      return "WITHDRAWN";
    default:
      return "SUBMITTED";
  }
}

export function migrateApplicationRecord(
  app: ApplicationRecord,
): ApplicationRecord {
  const normalizedStage = normalizeApplicationStage(app.stage, app.inProgress);
  const terminal = isTerminalApplicationStage(normalizedStage);
  return {
    ...app,
    stage: normalizedStage,
    inProgress: !terminal,
    terminalOutcome: terminal
      ? (app.terminalOutcome ??
        (normalizedStage as TerminalApplicationOutcome))
      : undefined,
    notes: Array.isArray(app.notes) ? app.notes : [],
    stageHistory: Array.isArray(app.stageHistory) ? app.stageHistory : [],
  };
}

export function canPartnerViewApplication(
  app: ApplicationRecord,
  partnerId: string,
): boolean {
  return app.partnerId === partnerId;
}

export function canPartnerAddApplicationNote(
  app: ApplicationRecord,
  partnerId: string,
): boolean {
  return app.partnerId === partnerId && !isTerminalApplicationStage(app.stage);
}

export function canRoleMutateApplicationStage(role: UserRole): boolean {
  return role === "operations";
}

export type ApplicationLifecycleFilter = "all" | "active" | "terminal";
export type ApplicationSortOption = "latest_submission" | "latest_update";

export interface ApplicationFilterParams {
  searchQuery: string;
  stage: "all" | ApplicationStage;
  jobId: string;
  lifecycle: ApplicationLifecycleFilter;
  sortBy: ApplicationSortOption;
  partnerFilterId?: string;
  company?: string;
}

export const DEFAULT_APPLICATION_FILTERS: ApplicationFilterParams = {
  searchQuery: "",
  stage: "all",
  jobId: "all",
  lifecycle: "all",
  sortBy: "latest_submission",
  partnerFilterId: "all",
  company: "all",
};

export interface ApplicationMetrics {
  totalCount: number;
  activeCount: number;
  interviewsCount: number;
  offersCount: number;
  hiredCount: number;
}

export function calculateApplicationMetrics(
  applications: ApplicationRecord[],
): ApplicationMetrics {
  let activeCount = 0;
  let interviewsCount = 0;
  let offersCount = 0;
  let hiredCount = 0;

  for (const app of applications) {
    if (!isTerminalApplicationStage(app.stage)) {
      activeCount += 1;
    }
    if (app.stage === "INTERVIEW") {
      interviewsCount += 1;
    }
    if (app.stage === "OFFER") {
      offersCount += 1;
    }
    if (app.stage === "HIRED") {
      hiredCount += 1;
    }
  }

  return {
    totalCount: applications.length,
    activeCount,
    interviewsCount,
    offersCount,
    hiredCount,
  };
}

export function filterAndSortApplications(params: {
  applications: ApplicationRecord[];
  filters: ApplicationFilterParams;
  partnerId: string | "all";
}): ApplicationRecord[] {
  const { applications, filters, partnerId } = params;
  const normalizedQuery = filters.searchQuery.trim().toLowerCase();

  const filtered = applications.filter((app) => {
    if (partnerId !== "all" && !canPartnerViewApplication(app, partnerId)) {
      return false;
    }

    if (
      filters.partnerFilterId &&
      filters.partnerFilterId !== "all" &&
      app.partnerId !== filters.partnerFilterId
    ) {
      return false;
    }

    if (
      filters.company &&
      filters.company !== "all" &&
      app.clientName !== filters.company
    ) {
      return false;
    }

    const terminal = isTerminalApplicationStage(app.stage);
    if (filters.lifecycle === "active" && terminal) {
      return false;
    }
    if (filters.lifecycle === "terminal" && !terminal) {
      return false;
    }

    if (filters.stage !== "all" && app.stage !== filters.stage) {
      return false;
    }

    if (filters.jobId !== "all" && app.jobId !== filters.jobId) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    return (
      app.candidateName.toLowerCase().includes(normalizedQuery) ||
      app.jobTitle.toLowerCase().includes(normalizedQuery) ||
      app.clientName.toLowerCase().includes(normalizedQuery)
    );
  });

  return [...filtered].sort((a, b) => {
    if (filters.sortBy === "latest_update") {
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    }
    return (
      new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );
  });
}

export function hasActiveApplicationFilters(
  filters: ApplicationFilterParams,
): boolean {
  return (
    filters.searchQuery.trim() !== "" ||
    filters.stage !== "all" ||
    filters.jobId !== "all" ||
    filters.lifecycle !== "all" ||
    filters.sortBy !== "latest_submission" ||
    Boolean(filters.partnerFilterId && filters.partnerFilterId !== "all") ||
    Boolean(filters.company && filters.company !== "all")
  );
}

export interface ApplicationTimelineItem {
  id: string;
  title: string;
  detail: string;
  actorLabel: string;
  timestamp: string;
  kind: "stage" | "activity";
  stage?: ApplicationStage;
}

export function buildApplicationTimeline(
  app: ApplicationRecord,
  activities: PartnerActivity[],
): ApplicationTimelineItem[] {
  const stageItems: ApplicationTimelineItem[] = app.stageHistory.map((ev) => ({
    id: ev.id,
    title: ev.fromStage
      ? `Stage moved: ${APPLICATION_STAGE_META[ev.fromStage].label} → ${APPLICATION_STAGE_META[ev.toStage].label}`
      : `Stage: ${APPLICATION_STAGE_META[ev.toStage].label}`,
    detail: ev.note,
    actorLabel: ev.actorName,
    timestamp: ev.timestamp,
    kind: "stage",
    stage: ev.toStage,
  }));

  // Stage transitions (SUBMITTED, stage changes, and WITHDRAWN closure) are already
  // represented in `stageHistory`; omit redundant stage-mirroring PartnerActivity rows
  // so timeline milestones are never duplicated.
  const leadActivityItems: ApplicationTimelineItem[] = activities
    .filter((act) => {
      if (act.leadId !== app.leadId) return false;
      if (
        act.type === "application_submitted" ||
        act.type === "application_stage_updated"
      ) {
        return false;
      }
      if (act.type === "lead_closed" && app.stage === "WITHDRAWN") {
        return false;
      }
      return true;
    })
    .map((act) => ({
      id: act.id,
      title: act.summary,
      detail: act.detail,
      actorLabel: act.actorName ?? "Partner Activity",
      timestamp: act.timestamp,
      kind: "activity",
    }));

  return [...stageItems, ...leadActivityItems].sort(
    (a, b) =>
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );
}

export interface ApplicationMutationState {
  jobs: Job[];
  candidates: CandidateProfile[];
  leads: Lead[];
  assignments: LeadAssignment[];
  applications: ApplicationRecord[];
  activities: PartnerActivity[];
}

export type ApplicationWorkflowResult =
  | {
      ok: true;
      state: ApplicationMutationState;
      message: string;
      application?: ApplicationRecord;
    }
  | { ok: false; error: string };

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function hasActiveCandidateJobApplication(
  applications: ApplicationRecord[],
  candidateId: string,
  jobId: string,
): boolean {
  return applications.some(
    (app) =>
      app.candidateId === candidateId &&
      app.jobId === jobId &&
      !isTerminalApplicationStage(app.stage),
  );
}

export function performSubmitLeadApplication(
  state: ApplicationMutationState,
  params: {
    leadId: string;
    partnerId: string;
    partnerName: string;
    compensationExpectation?: string;
    noticePeriod?: string;
    submissionSummary: string;
    qualificationConfirmed: boolean;
    candidateConsentConfirmed: boolean;
    now?: Date;
  },
): ApplicationWorkflowResult {
  const {
    leadId,
    partnerId,
    partnerName,
    compensationExpectation = "",
    noticePeriod = "",
    submissionSummary,
    qualificationConfirmed,
    candidateConsentConfirmed,
    now = new Date(),
  } = params;

  const lead = state.leads.find((item) => item.id === leadId);
  if (!lead) {
    return { ok: false, error: "Lead not found." };
  }

  if (lead.partnerId !== partnerId || !lead.isActive) {
    return {
      ok: false,
      error: "Only the active owning Talent Partner can submit this lead.",
    };
  }

  if (lead.status !== "QUALIFIED") {
    return {
      ok: false,
      error:
        "Lead must reach QUALIFIED status before submitting an application.",
    };
  }

  const candidate = state.candidates.find((c) => c.id === lead.candidateId);
  if (!candidate) {
    return { ok: false, error: "Candidate profile not found." };
  }
  if (candidate.doNotContact) {
    return {
      ok: false,
      error: "Cannot submit a candidate marked Do Not Contact.",
    };
  }

  if (!qualificationConfirmed) {
    return {
      ok: false,
      error: "Please confirm candidate qualification before submitting.",
    };
  }

  if (!candidateConsentConfirmed) {
    return {
      ok: false,
      error: "Candidate submission consent is required.",
    };
  }

  const trimmedSummary = submissionSummary.trim();
  if (!trimmedSummary) {
    return {
      ok: false,
      error: "Please provide a brief submission summary for the client.",
    };
  }

  const job = state.jobs.find((j) => j.id === lead.jobId);
  if (!job) {
    return { ok: false, error: "Associated job record was not found." };
  }
  if (job.status === "CLOSED") {
    return {
      ok: false,
      error: "Cannot submit an application to a CLOSED job.",
    };
  }
  if (job.status === "PAUSED") {
    return {
      ok: false,
      error: "New application submissions are blocked while this job is PAUSED.",
    };
  }

  if (
    hasActiveCandidateJobApplication(
      state.applications,
      lead.candidateId,
      lead.jobId,
    )
  ) {
    return {
      ok: false,
      error:
        "Duplicate submission blocked: an active application already exists for this candidate and job.",
    };
  }

  const nowIso = now.toISOString();
  const appId = createId("app");

  const newApplication: ApplicationRecord = {
    id: appId,
    leadId: lead.id,
    candidateId: lead.candidateId,
    candidateName: lead.candidateName,
    jobId: lead.jobId,
    jobTitle: lead.jobTitle,
    clientName: lead.clientName,
    partnerId,
    stage: "SUBMITTED",
    submittedAt: nowIso,
    updatedAt: nowIso,
    inProgress: true,
    compensationExpectation: compensationExpectation.trim() || undefined,
    noticePeriod: noticePeriod.trim() || undefined,
    submissionSummary: trimmedSummary,
    candidateConsentConfirmed: true,
    nextStepNote: APPLICATION_STAGE_META.SUBMITTED.defaultNextStep,
    notes: [],
    stageHistory: [
      {
        id: createId("sh"),
        fromStage: null,
        toStage: "SUBMITTED",
        actorId: partnerId,
        actorName: partnerName,
        actorRole: "partner",
        note: trimmedSummary,
        timestamp: nowIso,
      },
    ],
  };

  const updatedLead: Lead = {
    ...lead,
    status: "SUBMITTED",
    firstMeaningfulActivityAt: lead.firstMeaningfulActivityAt ?? nowIso,
    lastActivityAt: nowIso,
    lastActivitySummary: `Submitted application to ${lead.clientName}`,
    nextActionLabel: "Track application",
    updatedAt: nowIso,
  };

  const updatedAssignments = state.assignments.map((asg) =>
    asg.leadId === lead.id && asg.status === "ACTIVE"
      ? {
          ...asg,
          status: "COMPLETED" as AssignmentStatus,
          firstMeaningfulActivityAt: asg.firstMeaningfulActivityAt ?? nowIso,
          completedAt: nowIso,
        }
      : asg,
  );

  const newActivity: PartnerActivity = {
    id: createId("act"),
    leadId: lead.id,
    applicationId: newApplication.id,
    jobId: lead.jobId,
    candidateName: lead.candidateName,
    jobTitle: lead.jobTitle,
    clientName: lead.clientName,
    partnerId,
    actorName: partnerName,
    actorRole: "partner",
    type: "application_submitted",
    summary: `Submitted candidate application to ${lead.clientName}`,
    detail: trimmedSummary,
    previousValue: "QUALIFIED",
    newValue: "SUBMITTED",
    timestamp: nowIso,
  };

  return {
    ok: true,
    application: newApplication,
    message: `Application submitted for ${lead.candidateName} (${lead.jobTitle}).`,
    state: {
      ...state,
      leads: state.leads.map((item) =>
        item.id === lead.id ? updatedLead : item,
      ),
      assignments: updatedAssignments,
      applications: [newApplication, ...state.applications],
      activities: [newActivity, ...state.activities],
    },
  };
}

export function performPartnerAddApplicationNote(
  state: ApplicationMutationState,
  params: {
    applicationId: string;
    partnerId: string;
    partnerName: string;
    content: string;
    now?: Date;
  },
): ApplicationWorkflowResult {
  const {
    applicationId,
    partnerId,
    partnerName,
    content,
    now = new Date(),
  } = params;
  const trimmed = content.trim();
  if (!trimmed) {
    return { ok: false, error: "Please enter a note before saving." };
  }

  const app = state.applications.find((item) => item.id === applicationId);
  if (!app) {
    return { ok: false, error: "Application not found." };
  }
  if (!canPartnerViewApplication(app, partnerId)) {
    return {
      ok: false,
      error: "You do not have permission to modify another partner's application.",
    };
  }
  if (isTerminalApplicationStage(app.stage)) {
    return {
      ok: false,
      error: "Cannot add notes to an application with a terminal outcome.",
    };
  }

  const nowIso = now.toISOString();
  const newNote: ApplicationNote = {
    id: createId("note"),
    authorId: partnerId,
    authorName: partnerName,
    authorRole: "partner",
    content: trimmed,
    createdAt: nowIso,
  };

  const updatedApp: ApplicationRecord = {
    ...app,
    updatedAt: nowIso,
    notes: [newNote, ...app.notes],
  };

  const newActivity: PartnerActivity = {
    id: createId("act"),
    leadId: app.leadId,
    applicationId: app.id,
    jobId: app.jobId,
    candidateName: app.candidateName,
    jobTitle: app.jobTitle,
    clientName: app.clientName,
    partnerId,
    actorName: partnerName,
    actorRole: "partner",
    type: "partner_note_added",
    summary: `Added partner note on ${app.candidateName}`,
    detail: trimmed,
    newValue: "Partner note recorded",
    reason: trimmed,
    timestamp: nowIso,
  };

  return {
    ok: true,
    application: updatedApp,
    message: "Partner note added.",
    state: {
      ...state,
      applications: state.applications.map((item) =>
        item.id === app.id ? updatedApp : item,
      ),
      activities: [newActivity, ...state.activities],
    },
  };
}

export function performOperationsAdvanceApplicationStage(
  state: ApplicationMutationState,
  params: {
    applicationId: string;
    actorId: string;
    actorName: string;
    actorRole: UserRole;
    nextStage: ApplicationStage;
    note?: string;
    now?: Date;
  },
): ApplicationWorkflowResult {
  const {
    applicationId,
    actorId,
    actorName,
    actorRole,
    nextStage,
    note = "",
    now = new Date(),
  } = params;

  if (!canRoleMutateApplicationStage(actorRole)) {
    return {
      ok: false,
      error:
        "Talent Partners cannot change client review, interview, offer, or hiring decisions. Stage transitions are controlled by TalentXO Operations.",
    };
  }

  const app = state.applications.find((item) => item.id === applicationId);
  if (!app) {
    return { ok: false, error: "Application not found." };
  }

  const allowed = ALLOWED_APPLICATION_STAGE_TRANSITIONS[app.stage];
  if (!allowed.includes(nextStage)) {
    return {
      ok: false,
      error: `Invalid application transition from ${app.stage} to ${nextStage}.`,
    };
  }

  const job = state.jobs.find((j) => j.id === app.jobId);
  if (!job) {
    return { ok: false, error: "Associated job record not found." };
  }
  // Existing applications on PAUSED or CLOSED jobs may continue progressing via Operations
  // so historical candidate pipelines are never stranded; new submissions remain blocked.

  const nowIso = now.toISOString();
  const trimmedNote = note.trim();
  const isTerminal = isTerminalApplicationStage(nextStage);
  const stageMeta = APPLICATION_STAGE_META[nextStage];

  const stageEvent: ApplicationStageEvent = {
    id: createId("sh"),
    fromStage: app.stage,
    toStage: nextStage,
    actorId,
    actorName,
    actorRole: "operations",
    note: trimmedNote || stageMeta.description,
    timestamp: nowIso,
  };

  const updatedApp: ApplicationRecord = {
    ...app,
    stage: nextStage,
    updatedAt: nowIso,
    inProgress: !isTerminal,
    terminalOutcome: isTerminal
      ? (nextStage as TerminalApplicationOutcome)
      : undefined,
    terminalReason: isTerminal
      ? trimmedNote || stageMeta.description
      : undefined,
    closedAt: isTerminal ? nowIso : undefined,
    nextStepNote: stageMeta.defaultNextStep,
    stageHistory: [...app.stageHistory, stageEvent],
  };

  // Keep linked lead synchronized if application reaches terminal outcome.
  const updatedLeads = isTerminal
    ? state.leads.map((lead) =>
        lead.id === app.leadId
          ? {
              ...lead,
              status: "CLOSED" as const,
              closedReason:
                nextStage === "WITHDRAWN"
                  ? ("NOT_INTERESTED" as const)
                  : nextStage === "REJECTED"
                    ? ("NOT_QUALIFIED" as const)
                    : ("JOB_CLOSED" as const),
              isActive: false,
              nextActionLabel: stageMeta.label,
              lastActivityAt: nowIso,
              lastActivitySummary: `Application ${stageMeta.label.toLowerCase()}`,
              updatedAt: nowIso,
            }
          : lead,
      )
    : state.leads;

  const newActivity: PartnerActivity = {
    id: createId("act"),
    leadId: app.leadId,
    applicationId: app.id,
    jobId: app.jobId,
    candidateName: app.candidateName,
    jobTitle: app.jobTitle,
    clientName: app.clientName,
    partnerId: app.partnerId,
    actorName,
    actorRole: "operations",
    type: "application_stage_updated",
    summary: `Application moved to ${stageMeta.label}`,
    detail: trimmedNote || stageMeta.description,
    previousValue: app.stage,
    newValue: nextStage,
    reason: trimmedNote || undefined,
    timestamp: nowIso,
  };

  return {
    ok: true,
    application: updatedApp,
    message: `Application stage updated to ${stageMeta.label}.`,
    state: {
      ...state,
      leads: updatedLeads,
      applications: state.applications.map((item) =>
        item.id === app.id ? updatedApp : item,
      ),
      activities: [newActivity, ...state.activities],
    },
  };
}

export function performOperationsAddApplicationNote(
  state: ApplicationMutationState,
  params: {
    applicationId: string;
    actorId: string;
    actorName: string;
    actorRole: UserRole;
    content: string;
    now?: Date;
  },
): ApplicationWorkflowResult {
  const {
    applicationId,
    actorId,
    actorName,
    actorRole,
    content,
    now = new Date(),
  } = params;

  if (actorRole !== "operations") {
    return {
      ok: false,
      error: "Only TalentXO Operations can record operational notes.",
    };
  }

  const trimmed = content.trim();
  if (!trimmed) {
    return { ok: false, error: "Please enter an operational note before saving." };
  }

  const app = state.applications.find((item) => item.id === applicationId);
  if (!app) {
    return { ok: false, error: "Application not found." };
  }

  const nowIso = now.toISOString();
  const newNote: ApplicationNote = {
    id: createId("note"),
    authorId: actorId,
    authorName: actorName,
    authorRole: "operations",
    content: trimmed,
    createdAt: nowIso,
  };

  const updatedApp: ApplicationRecord = {
    ...app,
    updatedAt: nowIso,
    notes: [newNote, ...app.notes],
  };

  const newActivity: PartnerActivity = {
    id: createId("act"),
    leadId: app.leadId,
    applicationId: app.id,
    jobId: app.jobId,
    candidateName: app.candidateName,
    jobTitle: app.jobTitle,
    clientName: app.clientName,
    partnerId: app.partnerId,
    actorName,
    actorRole: "operations",
    type: "ops_note_added",
    summary: `Operations added note on ${app.candidateName}`,
    detail: trimmed,
    newValue: "Operational note recorded",
    reason: trimmed,
    timestamp: nowIso,
  };

  return {
    ok: true,
    application: updatedApp,
    message: "Operational note recorded.",
    state: {
      ...state,
      applications: state.applications.map((item) =>
        item.id === app.id ? updatedApp : item,
      ),
      activities: [newActivity, ...state.activities],
    },
  };
}

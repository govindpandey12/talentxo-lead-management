import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  createInitialWorkspaceData,
  DEMO_PARTNER_ID,
  PARTNER_DIRECTORY,
} from "@/data/mockWorkspace";
import {
  migrateApplicationRecord,
  performOperationsAddApplicationNote,
  performOperationsAdvanceApplicationStage,
  performPartnerAddApplicationNote,
  performSubmitLeadApplication,
  type ApplicationWorkflowResult,
} from "@/services/applicationService";
import {
  DEFAULT_OPS_ACTOR_ID,
  DEFAULT_OPS_ACTOR_NAME,
  performOperationsAssignLead,
  performOperationsChangeJobStatus,
  performOperationsReassignLead,
  performOperationsReleaseLead,
  type OpsWorkflowResult,
} from "@/services/opsService";
import {
  performClaimLead,
  performLogOutreach,
  performRecordCandidateResponse,
  performReleaseLead,
  performScheduleFollowUp,
  performUpdateLeadStatus,
  type WorkflowResult,
} from "@/services/leadWorkflowService";
import { safeLocalStorage } from "@/services/storage";
import type {
  ApplicationRecord,
  ApplicationStage,
  CandidateProfile,
  FollowUpRecord,
  Job,
  JobStatus,
  Lead,
  LeadAssignment,
  LeadClosedReason,
  LeadStatus,
  PartnerActivity,
  TalentPartnerRecord,
  UserRole,
} from "@/types";

export const WORKSPACE_STORAGE_KEY = "talentxo.lead-manager.workspace.v7";
export const WORKSPACE_SCHEMA_VERSION = 7;

function getLocalDayKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export interface ActionFeedback {
  ok: boolean;
  message: string;
  applicationId?: string;
}

interface WorkspaceState {
  seedDayKey: string;
  schemaVersion: number;
  partners: TalentPartnerRecord[];
  jobs: Job[];
  candidates: CandidateProfile[];
  leads: Lead[];
  assignments: LeadAssignment[];
  applications: ApplicationRecord[];
  activities: PartnerActivity[];
  followUps: FollowUpRecord[];
  ensureFreshDemoSeed: () => void;
  resetDemoData: () => ActionFeedback;
  claimLead: (leadId: string, partnerId?: string) => ActionFeedback;
  logOutreach: (params: {
    leadId: string;
    channel: "Email" | "LinkedIn" | "Phone";
    summary: string;
    partnerId?: string;
  }) => ActionFeedback;
  recordCandidateResponse: (params: {
    leadId: string;
    outcome: "interested" | "neutral" | "needs_follow_up";
    summary: string;
    partnerId?: string;
  }) => ActionFeedback;
  scheduleFollowUp: (params: {
    leadId: string;
    followUpIso: string;
    note: string;
    partnerId?: string;
  }) => ActionFeedback;
  updateLeadStatus: (params: {
    leadId: string;
    nextStatus: LeadStatus;
    note?: string;
    closedReason?: LeadClosedReason;
    partnerId?: string;
  }) => ActionFeedback;
  releaseLead: (params: {
    leadId: string;
    reasonNote?: string;
    partnerId?: string;
  }) => ActionFeedback;
  submitLeadApplication: (params: {
    leadId: string;
    compensationExpectation?: string;
    noticePeriod?: string;
    submissionSummary: string;
    qualificationConfirmed: boolean;
    candidateConsentConfirmed: boolean;
    partnerId?: string;
  }) => ActionFeedback;
  addApplicationNote: (params: {
    applicationId: string;
    content: string;
    partnerId?: string;
  }) => ActionFeedback;
  advanceApplicationStageByOperations: (params: {
    applicationId: string;
    nextStage: ApplicationStage;
    actorRole: UserRole;
    actorId?: string;
    actorName?: string;
    note?: string;
  }) => ActionFeedback;
  addOperationsApplicationNote: (params: {
    applicationId: string;
    content: string;
    actorRole: UserRole;
    actorId?: string;
    actorName?: string;
  }) => ActionFeedback;
  assignLeadByOperations: (params: {
    leadId: string;
    targetPartnerId: string;
    actorRole: UserRole;
    actorName?: string;
    reasonNote?: string;
  }) => ActionFeedback;
  reassignLeadByOperations: (params: {
    leadId: string;
    targetPartnerId: string;
    reason: string;
    actorRole: UserRole;
    actorName?: string;
  }) => ActionFeedback;
  releaseLeadByOperations: (params: {
    leadId: string;
    reason: string;
    actorRole: UserRole;
    actorName?: string;
  }) => ActionFeedback;
  changeJobStatusByOperations: (params: {
    jobId: string;
    nextStatus: JobStatus;
    reason: string;
    actorRole: UserRole;
    actorName?: string;
  }) => ActionFeedback;
}

const initialSeed = createInitialWorkspaceData(new Date());

function applyWorkflowResult(
  set: (partial: Partial<WorkspaceState>) => void,
  result: WorkflowResult | ApplicationWorkflowResult | OpsWorkflowResult,
): ActionFeedback {
  if (!result.ok) {
    return { ok: false, message: result.error };
  }
  set({
    jobs: result.state.jobs,
    candidates: result.state.candidates,
    leads: result.state.leads,
    assignments: result.state.assignments,
    applications: result.state.applications,
    activities: result.state.activities,
    ...("followUps" in result.state && result.state.followUps
      ? { followUps: result.state.followUps }
      : {}),
  });
  return {
    ok: true,
    message: result.message,
    applicationId:
      "application" in result ? result.application?.id : undefined,
  };
}

export function isValidPersistedWorkspaceShape(
  candidateState: unknown,
): candidateState is Partial<WorkspaceState> {
  if (!candidateState || typeof candidateState !== "object") return false;
  const s = candidateState as Partial<WorkspaceState>;
  return (
    s.schemaVersion === WORKSPACE_SCHEMA_VERSION &&
    Array.isArray(s.partners) &&
    Array.isArray(s.jobs) &&
    Array.isArray(s.candidates) &&
    Array.isArray(s.leads) &&
    Array.isArray(s.assignments) &&
    Array.isArray(s.applications) &&
    Array.isArray(s.activities) &&
    Array.isArray(s.followUps) &&
    s.jobs.length > 0 &&
    s.leads.length > 0
  );
}

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      seedDayKey: getLocalDayKey(new Date()),
      schemaVersion: WORKSPACE_SCHEMA_VERSION,
      partners: initialSeed.partners,
      jobs: initialSeed.jobs,
      candidates: initialSeed.candidates,
      leads: initialSeed.leads,
      assignments: initialSeed.assignments,
      applications: initialSeed.applications,
      activities: initialSeed.activities,
      followUps: initialSeed.followUps,
      ensureFreshDemoSeed: () => {
        const currentDayKey = getLocalDayKey(new Date());
        const state = get();
        if (
          state.seedDayKey !== currentDayKey ||
          !isValidPersistedWorkspaceShape(state)
        ) {
          const fresh = createInitialWorkspaceData(new Date());
          set({
            seedDayKey: currentDayKey,
            schemaVersion: WORKSPACE_SCHEMA_VERSION,
            partners: fresh.partners,
            jobs: fresh.jobs,
            candidates: fresh.candidates,
            leads: fresh.leads,
            assignments: fresh.assignments,
            applications: fresh.applications,
            activities: fresh.activities,
            followUps: fresh.followUps,
          });
        }
      },
      resetDemoData: () => {
        const now = new Date();
        const fresh = createInitialWorkspaceData(now);
        set({
          seedDayKey: getLocalDayKey(now),
          schemaVersion: WORKSPACE_SCHEMA_VERSION,
          partners: fresh.partners,
          jobs: fresh.jobs,
          candidates: fresh.candidates,
          leads: fresh.leads,
          assignments: fresh.assignments,
          applications: fresh.applications,
          activities: fresh.activities,
          followUps: fresh.followUps,
        });
        return {
          ok: true,
          message:
            "Demo workspace restored to its original dataset.",
        };
      },
      claimLead: (leadId, partnerId = DEMO_PARTNER_ID) => {
        const state = get();
        const result = performClaimLead(state, {
          leadId,
          partnerId,
          partnerNames: PARTNER_DIRECTORY,
          now: new Date(),
        });
        return applyWorkflowResult(set, result);
      },
      logOutreach: ({
        leadId,
        channel,
        summary,
        partnerId = DEMO_PARTNER_ID,
      }) => {
        const state = get();
        const result = performLogOutreach(state, {
          leadId,
          partnerId,
          channel,
          summary,
          now: new Date(),
        });
        return applyWorkflowResult(set, result);
      },
      recordCandidateResponse: ({
        leadId,
        outcome,
        summary,
        partnerId = DEMO_PARTNER_ID,
      }) => {
        const state = get();
        const result = performRecordCandidateResponse(state, {
          leadId,
          partnerId,
          outcome,
          summary,
          now: new Date(),
        });
        return applyWorkflowResult(set, result);
      },
      scheduleFollowUp: ({
        leadId,
        followUpIso,
        note,
        partnerId = DEMO_PARTNER_ID,
      }) => {
        const state = get();
        const result = performScheduleFollowUp(state, {
          leadId,
          partnerId,
          followUpIso,
          note,
          now: new Date(),
        });
        return applyWorkflowResult(set, result);
      },
      updateLeadStatus: ({
        leadId,
        nextStatus,
        note,
        closedReason,
        partnerId = DEMO_PARTNER_ID,
      }) => {
        const state = get();
        const result = performUpdateLeadStatus(state, {
          leadId,
          partnerId,
          nextStatus,
          note,
          closedReason,
          now: new Date(),
        });
        return applyWorkflowResult(set, result);
      },
      releaseLead: ({
        leadId,
        reasonNote,
        partnerId = DEMO_PARTNER_ID,
      }) => {
        const state = get();
        const result = performReleaseLead(state, {
          leadId,
          partnerId,
          reasonNote,
          now: new Date(),
        });
        return applyWorkflowResult(set, result);
      },
      submitLeadApplication: ({
        leadId,
        compensationExpectation,
        noticePeriod,
        submissionSummary,
        qualificationConfirmed,
        candidateConsentConfirmed,
        partnerId = DEMO_PARTNER_ID,
      }) => {
        const state = get();
        const partnerName = PARTNER_DIRECTORY[partnerId] ?? "Talent Partner";
        const result = performSubmitLeadApplication(state, {
          leadId,
          partnerId,
          partnerName,
          compensationExpectation,
          noticePeriod,
          submissionSummary,
          qualificationConfirmed,
          candidateConsentConfirmed,
          now: new Date(),
        });
        return applyWorkflowResult(set, result);
      },
      addApplicationNote: ({
        applicationId,
        content,
        partnerId = DEMO_PARTNER_ID,
      }) => {
        const state = get();
        const partnerName = PARTNER_DIRECTORY[partnerId] ?? "Talent Partner";
        const result = performPartnerAddApplicationNote(state, {
          applicationId,
          partnerId,
          partnerName,
          content,
          now: new Date(),
        });
        return applyWorkflowResult(set, result);
      },
      advanceApplicationStageByOperations: ({
        applicationId,
        nextStage,
        actorRole,
        actorId = DEFAULT_OPS_ACTOR_ID,
        actorName = DEFAULT_OPS_ACTOR_NAME,
        note,
      }) => {
        const state = get();
        const result = performOperationsAdvanceApplicationStage(state, {
          applicationId,
          actorId,
          actorName,
          actorRole,
          nextStage,
          note,
          now: new Date(),
        });
        return applyWorkflowResult(set, result);
      },
      addOperationsApplicationNote: ({
        applicationId,
        content,
        actorRole,
        actorId = DEFAULT_OPS_ACTOR_ID,
        actorName = DEFAULT_OPS_ACTOR_NAME,
      }) => {
        const state = get();
        const result = performOperationsAddApplicationNote(state, {
          applicationId,
          actorId,
          actorName,
          actorRole,
          content,
          now: new Date(),
        });
        return applyWorkflowResult(set, result);
      },
      assignLeadByOperations: ({
        leadId,
        targetPartnerId,
        actorRole,
        actorName = DEFAULT_OPS_ACTOR_NAME,
        reasonNote,
      }) => {
        const state = get();
        const result = performOperationsAssignLead(state, {
          leadId,
          targetPartnerId,
          actorRole,
          actorName,
          reasonNote,
          now: new Date(),
        });
        return applyWorkflowResult(set, result);
      },
      reassignLeadByOperations: ({
        leadId,
        targetPartnerId,
        reason,
        actorRole,
        actorName = DEFAULT_OPS_ACTOR_NAME,
      }) => {
        const state = get();
        const result = performOperationsReassignLead(state, {
          leadId,
          targetPartnerId,
          reason,
          actorRole,
          actorName,
          now: new Date(),
        });
        return applyWorkflowResult(set, result);
      },
      releaseLeadByOperations: ({
        leadId,
        reason,
        actorRole,
        actorName = DEFAULT_OPS_ACTOR_NAME,
      }) => {
        const state = get();
        const result = performOperationsReleaseLead(state, {
          leadId,
          reason,
          actorRole,
          actorName,
          now: new Date(),
        });
        return applyWorkflowResult(set, result);
      },
      changeJobStatusByOperations: ({
        jobId,
        nextStatus,
        reason,
        actorRole,
        actorName = DEFAULT_OPS_ACTOR_NAME,
      }) => {
        const state = get();
        const result = performOperationsChangeJobStatus(state, {
          jobId,
          nextStatus,
          reason,
          actorRole,
          actorName,
          now: new Date(),
        });
        return applyWorkflowResult(set, result);
      },
    }),
    {
      name: WORKSPACE_STORAGE_KEY,
      version: WORKSPACE_SCHEMA_VERSION,
      storage: createJSONStorage(() => safeLocalStorage),
      migrate: (persistedState: unknown, version: number) => {
        const candidate = persistedState as Partial<WorkspaceState> | undefined;
        const hasValidCore =
          Boolean(candidate) &&
          typeof candidate === "object" &&
          Array.isArray(candidate?.partners) &&
          Array.isArray(candidate?.jobs) &&
          Array.isArray(candidate?.candidates) &&
          Array.isArray(candidate?.leads) &&
          Array.isArray(candidate?.assignments) &&
          Array.isArray(candidate?.applications) &&
          Array.isArray(candidate?.activities) &&
          Array.isArray(candidate?.followUps) &&
          (candidate?.jobs?.length ?? 0) > 0 &&
          (candidate?.leads?.length ?? 0) > 0;

        if ((version === 6 || version === 7) && hasValidCore && candidate) {
          return {
            ...candidate,
            schemaVersion: WORKSPACE_SCHEMA_VERSION,
            applications: (candidate.applications ?? []).map(
              migrateApplicationRecord,
            ),
          };
        }

        const fresh = createInitialWorkspaceData(new Date());
        return {
          seedDayKey: getLocalDayKey(new Date()),
          schemaVersion: WORKSPACE_SCHEMA_VERSION,
          partners: fresh.partners,
          jobs: fresh.jobs,
          candidates: fresh.candidates,
          leads: fresh.leads,
          assignments: fresh.assignments,
          applications: fresh.applications,
          activities: fresh.activities,
          followUps: fresh.followUps,
        };
      },
      partialize: (state) => ({
        seedDayKey: state.seedDayKey,
        schemaVersion: state.schemaVersion,
        partners: state.partners,
        jobs: state.jobs,
        candidates: state.candidates,
        leads: state.leads,
        assignments: state.assignments,
        applications: state.applications,
        activities: state.activities,
        followUps: state.followUps,
      }),
    },
  ),
);

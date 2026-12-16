export type ApplicationStage =
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "INTERVIEW"
  | "OFFER"
  | "HIRED"
  | "REJECTED"
  | "WITHDRAWN";

export type TerminalApplicationOutcome = "HIRED" | "REJECTED" | "WITHDRAWN";

export interface ApplicationNote {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: "partner" | "operations";
  content: string;
  createdAt: string;
}

export interface ApplicationStageEvent {
  id: string;
  fromStage: ApplicationStage | null;
  toStage: ApplicationStage;
  actorId: string;
  actorName: string;
  actorRole: "partner" | "operations";
  note: string;
  timestamp: string;
}

export interface ApplicationRecord {
  id: string;
  leadId: string;
  candidateId: string;
  candidateName: string;
  jobId: string;
  jobTitle: string;
  clientName: string;
  partnerId: string;
  stage: ApplicationStage;
  submittedAt: string;
  updatedAt: string;
  inProgress: boolean;
  terminalOutcome?: TerminalApplicationOutcome;
  terminalReason?: string;
  closedAt?: string;
  compensationExpectation?: string;
  noticePeriod?: string;
  submissionSummary?: string;
  candidateConsentConfirmed?: boolean;
  nextStepNote?: string;
  notes: ApplicationNote[];
  stageHistory: ApplicationStageEvent[];
}

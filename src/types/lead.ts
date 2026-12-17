import type { UserRole } from "./role";

export type LeadStatus =
  | "AVAILABLE"
  | "CLAIMED"
  | "CONTACTED"
  | "INTERESTED"
  | "QUALIFIED"
  | "SUBMITTED"
  | "CLOSED";

export type LeadClosedReason =
  | "NOT_INTERESTED"
  | "NOT_QUALIFIED"
  | "UNREACHABLE"
  | "JOB_CLOSED"
  | "APPLIED_ELSEWHERE"
  | "DO_NOT_CONTACT";

export type AssignmentStatus =
  | "ACTIVE"
  | "RELEASED"
  | "EXPIRED"
  | "REVOKED"
  | "COMPLETED";

export type MatchRelevance = "High" | "Strong" | "Moderate";

export type AttentionSeverity = "overdue" | "upcoming";

export type AttentionReason =
  | "first_outreach_overdue"
  | "first_outreach_approaching"
  | "follow_up_due"
  | "assignment_expiring";

export interface LeadAssignment {
  id: string;
  leadId: string;
  jobId: string;
  candidateId: string;
  partnerId: string;
  status: AssignmentStatus;
  assignedAt: string;
  firstActivityDeadlineAt: string;
  expiresAt: string;
  firstMeaningfulActivityAt: string | null;
  releasedAt?: string;
  completedAt?: string;
  revokedAt?: string;
  assignedByActorName?: string;
  assignedByRole?: UserRole;
  reasonNote?: string;
}

export interface Lead {
  id: string;
  candidateId: string;
  candidateName: string;
  candidateTitle: string;
  candidateLocation: string;
  jobId: string;
  jobTitle: string;
  clientName: string;
  partnerId: string | null;
  status: LeadStatus;
  closedReason?: LeadClosedReason;
  matchRelevance: MatchRelevance;
  matchReasons: string[];
  availabilityWarning?: string;
  assignedAt: string | null;
  assignmentExpiresAt: string | null;
  firstMeaningfulActivityAt: string | null;
  lastActivityAt: string | null;
  lastActivitySummary: string;
  nextFollowUpAt: string | null;
  nextFollowUpNote: string | null;
  nextActionLabel: string;
  updatedAt: string;
  isActive: boolean;
}

export interface AttentionItem {
  id: string;
  lead: Lead;
  reason: AttentionReason;
  severity: AttentionSeverity;
  badgeLabel: string;
  title: string;
  detail: string;
  deadlineAt: string;
  deadlineLabel: string;
  actionLabel: string;
  ownershipRetainedNotice?: string;
}

export interface LeadSummaryMetrics {
  activeLeadsCount: number;
  activeJobsCount: number;
  firstOutreachDueCount: number;
  firstOutreachOverdueCount: number;
  firstOutreachApproachingCount: number;
  followUpsTodayCount: number;
  applicationsInProgressCount: number;
  applicationsInterviewingCount: number;
  expiringAssignmentsCount: number;
}

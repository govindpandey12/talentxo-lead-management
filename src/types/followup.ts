export type FollowUpStatus =
  | "DUE_TODAY"
  | "UPCOMING"
  | "OVERDUE"
  | "COMPLETED"
  | "CANCELLED";

export interface FollowUpRecord {
  id: string;
  leadId: string;
  partnerId: string;
  candidateName: string;
  jobTitle: string;
  clientName: string;
  scheduledAt: string;
  note: string;
  status: FollowUpStatus;
  completedAt?: string;
  cancelledAt?: string;
}

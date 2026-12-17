import type { UserRole } from "./role";

export type PartnerActivityType =
  | "lead_claimed"
  | "lead_assigned"
  | "lead_reassigned"
  | "outreach"
  | "candidate_response"
  | "status_change"
  | "qualification"
  | "application_submitted"
  | "application_stage_updated"
  | "partner_note_added"
  | "ops_note_added"
  | "follow_up_scheduled"
  | "lead_released"
  | "assignment_released"
  | "assignment_expired"
  | "lead_closed"
  | "job_status_changed";

export interface PartnerActivity {
  id: string;
  leadId: string;
  applicationId?: string;
  jobId?: string;
  candidateName: string;
  jobTitle: string;
  clientName: string;
  partnerId: string;
  actorName?: string;
  actorRole?: UserRole;
  type: PartnerActivityType;
  summary: string;
  detail: string;
  previousValue?: string;
  newValue?: string;
  reason?: string;
  timestamp: string;
}

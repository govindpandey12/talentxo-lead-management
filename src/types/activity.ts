export type PartnerActivityType =
  | "lead_claimed"
  | "outreach"
  | "candidate_response"
  | "status_change"
  | "qualification"
  | "application_submitted"
  | "application_stage_updated"
  | "partner_note_added"
  | "follow_up_scheduled"
  | "lead_released"
  | "lead_closed";

export interface PartnerActivity {
  id: string;
  leadId: string;
  applicationId?: string;
  candidateName: string;
  jobTitle: string;
  clientName: string;
  partnerId: string;
  actorName?: string;
  type: PartnerActivityType;
  summary: string;
  detail: string;
  timestamp: string;
}

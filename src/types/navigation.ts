import type { LucideIcon } from "lucide-react";
import type { UserRole } from "./role";

export type AppRoutePath =
  | "/partner/day"
  | "/partner/jobs"
  | "/partner/leads"
  | "/partner/leads/:leadId"
  | "/partner/applications"
  | "/ops"
  | "/ops/leads"
  | "/ops/leads/:leadId"
  | "/ops/assignments"
  | "/ops/partners"
  | "/ops/partners/:partnerId"
  | "/ops/applications"
  | "/ops/applications/:applicationId"
  | "/ops/jobs"
  | "/ops/jobs/:jobId"
  | "/ops/audit";

export interface NavItem {
  id: string;
  label: string;
  to: string;
  icon: LucideIcon;
  role: UserRole;
  description: string;
}

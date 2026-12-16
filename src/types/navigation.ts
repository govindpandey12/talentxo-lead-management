import type { LucideIcon } from "lucide-react";
import type { UserRole } from "./role";

export type AppRoutePath =
  | "/partner/day"
  | "/partner/jobs"
  | "/partner/leads"
  | "/partner/leads/:leadId"
  | "/partner/applications"
  | "/ops";

export interface NavItem {
  id: string;
  label: string;
  to: string;
  icon: LucideIcon;
  role: UserRole;
  description: string;
}

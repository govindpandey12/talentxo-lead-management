import {
  Briefcase,
  CalendarCheck2,
  ClipboardList,
  Settings2,
  Users,
} from "lucide-react";
import type { NavItem } from "@/types";

export const APP_NAV_ITEMS: NavItem[] = [
  {
    id: "partner-day",
    label: "My Day",
    to: "/partner/day",
    icon: CalendarCheck2,
    role: "partner",
    description: "Daily focus queue, follow-ups, and scheduled priorities.",
  },
  {
    id: "partner-jobs",
    label: "Jobs",
    to: "/partner/jobs",
    icon: Briefcase,
    role: "partner",
    description: "Open requisitions and hiring mandates assigned to you.",
  },
  {
    id: "partner-leads",
    label: "Leads",
    to: "/partner/leads",
    icon: Users,
    role: "partner",
    description: "Client and hiring manager leads across discovery stages.",
  },
  {
    id: "partner-applications",
    label: "Applications",
    to: "/partner/applications",
    icon: ClipboardList,
    role: "partner",
    description: "Candidate submissions and pipeline progression tracking.",
  },
  {
    id: "ops-overview",
    label: "Operations Hub",
    to: "/ops",
    icon: Settings2,
    role: "operations",
    description: "Lead triage, routing rules, and operational oversight.",
  },
];

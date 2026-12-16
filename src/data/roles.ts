import type { RoleConfig, UserRole } from "@/types";

export const ROLE_CONFIGS: Record<UserRole, RoleConfig> = {
  partner: {
    id: "partner",
    label: "Talent Partner",
    shortLabel: "Partner",
    description:
      "Manage daily recruitment priorities, assigned jobs, active leads, and candidate applications.",
    defaultRoute: "/partner/day",
    demoUser: {
      id: "demo-partner-1",
      name: "Maya Lin",
      title: "Senior Talent Partner",
      email: "maya.lin@talentxo.demo",
      initials: "ML",
    },
  },
  operations: {
    id: "operations",
    label: "Operations",
    shortLabel: "Ops",
    description:
      "Oversee lead intake, partner assignments, operational routing, and workspace configuration.",
    defaultRoute: "/ops",
    demoUser: {
      id: "demo-ops-1",
      name: "Alex Rivera",
      title: "Revenue & Talent Operations",
      email: "alex.rivera@talentxo.demo",
      initials: "AR",
    },
  },
};

export const ROLE_LIST: RoleConfig[] = [
  ROLE_CONFIGS.partner,
  ROLE_CONFIGS.operations,
];

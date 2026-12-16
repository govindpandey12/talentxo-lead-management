export type UserRole = "partner" | "operations";

export interface DemoUserProfile {
  id: string;
  name: string;
  title: string;
  email: string;
  initials: string;
}

export interface RoleConfig {
  id: UserRole;
  label: string;
  shortLabel: string;
  description: string;
  defaultRoute: string;
  demoUser: DemoUserProfile;
}

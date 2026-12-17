import type { UserRole } from "./role";

export interface DemoCredentialAccount {
  email: string;
  password: string;
  role: UserRole;
  label: string;
  landingRoute: string;
}

export interface DemoAuthSession {
  role: UserRole;
  email: string;
  userId: string;
  name: string;
  title: string;
  initials: string;
  signedInAt: string;
}

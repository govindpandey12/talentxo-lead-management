import { getDefaultRouteForRole, getRoleConfig } from "@/services/roleService";
import { safeLocalStorage } from "@/services/storage";
import type { DemoAuthSession, DemoCredentialAccount, UserRole } from "@/types";

/**
 * Dedicated localStorage key for demo authentication sessions.
 * Kept strictly separate from workspace data (`WORKSPACE_STORAGE_KEY`) so
 * logging out preserves workspace edits and Reset Demo Data preserves the session.
 *
 * SECURITY NOTE: Frontend-only prototype demonstration authentication.
 * Production deployments must use server-side authentication and RBAC.
 */
export const AUTH_SESSION_STORAGE_KEY = "talentxo.lead-manager.auth-session.v1";

export const DEMO_ACCOUNTS: readonly DemoCredentialAccount[] = [
  {
    email: "partner@talentxo.demo",
    password: "Partner@123",
    role: "partner",
    label: "Talent Partner",
    landingRoute: getDefaultRouteForRole("partner"),
  },
  {
    email: "operations@talentxo.demo",
    password: "Ops@123",
    role: "operations",
    label: "Operations",
    landingRoute: getDefaultRouteForRole("operations"),
  },
] as const;

export type DemoAuthResult =
  | {
      ok: true;
      session: DemoAuthSession;
      landingRoute: string;
    }
  | {
      ok: false;
      error: string;
    };

export function authenticateDemoCredentials(
  emailInput: string,
  passwordInput: string,
  now: Date = new Date(),
): DemoAuthResult {
  const normalizedEmail = emailInput.trim().toLowerCase();
  if (!normalizedEmail) {
    return { ok: false, error: "Please enter your email address." };
  }
  if (!passwordInput) {
    return { ok: false, error: "Please enter your password." };
  }

  // Email comparison is case-insensitive; password comparison is case-sensitive.
  const matched = DEMO_ACCOUNTS.find(
    (account) =>
      account.email.toLowerCase() === normalizedEmail &&
      account.password === passwordInput,
  );

  if (!matched) {
    return {
      ok: false,
      error:
        "Invalid email or password. Use one of the TalentXO demo accounts below.",
    };
  }

  const roleConfig = getRoleConfig(matched.role);
  const session: DemoAuthSession = {
    role: matched.role,
    email: matched.email,
    userId: roleConfig.demoUser.id,
    name: roleConfig.demoUser.name,
    title: roleConfig.demoUser.title,
    initials: roleConfig.demoUser.initials,
    signedInAt: now.toISOString(),
  };

  return {
    ok: true,
    session,
    landingRoute: getDefaultRouteForRole(matched.role),
  };
}

function isValidStoredSession(value: unknown): value is DemoAuthSession {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<DemoAuthSession>;
  const validRole: UserRole | boolean =
    candidate.role === "partner" || candidate.role === "operations";
  return (
    validRole &&
    typeof candidate.email === "string" &&
    candidate.email.length > 0 &&
    typeof candidate.userId === "string" &&
    typeof candidate.name === "string" &&
    typeof candidate.title === "string" &&
    typeof candidate.initials === "string" &&
    typeof candidate.signedInAt === "string"
  );
}

export function loadStoredAuthSession(): DemoAuthSession | null {
  const raw = safeLocalStorage.getItem(AUTH_SESSION_STORAGE_KEY);
  if (typeof raw !== "string" || !raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isValidStoredSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveStoredAuthSession(session: DemoAuthSession): void {
  safeLocalStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(session));
}

export function clearStoredAuthSession(): void {
  safeLocalStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
}

import { create } from "zustand";
import {
  authenticateDemoCredentials,
  clearStoredAuthSession,
  loadStoredAuthSession,
  saveStoredAuthSession,
  type DemoAuthResult,
} from "@/services/authService";
import { useAppStore } from "@/store/useAppStore";
import type { DemoAuthSession } from "@/types";

interface AuthState {
  session: DemoAuthSession | null;
  login: (email: string, password: string) => DemoAuthResult;
  logout: () => void;
  hydrateSessionFromStorage: () => DemoAuthSession | null;
}

const initialSession = loadStoredAuthSession();
if (initialSession) {
  useAppStore.getState().setActiveRole(initialSession.role);
}

export const useAuthStore = create<AuthState>()((set) => ({
  session: initialSession,
  login: (email, password) => {
    const result = authenticateDemoCredentials(email, password);
    if (!result.ok) {
      return result;
    }
    saveStoredAuthSession(result.session);
    useAppStore.getState().setActiveRole(result.session.role);
    set({ session: result.session });
    return result;
  },
  logout: () => {
    clearStoredAuthSession();
    // Preserve workspace data & reset active UI role cleanly back to neutral default
    useAppStore.getState().setActiveRole("partner");
    set({ session: null });
  },
  hydrateSessionFromStorage: () => {
    const stored = loadStoredAuthSession();
    if (stored) {
      useAppStore.getState().setActiveRole(stored.role);
    }
    set({ session: stored });
    return stored;
  },
}));

import type { StateStorage } from "zustand/middleware";

export const APP_STORAGE_KEY = "talentxo.lead-manager.app-state.v1";

/**
 * Safe localStorage adapter for Zustand persistence that gracefully handles
 * restricted storage environments.
 */
export const safeLocalStorage: StateStorage = {
  getItem: (name: string): string | null => {
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name: string, value: string): void => {
    try {
      window.localStorage.setItem(name, value);
    } catch {
      // Ignore storage quota or security errors in restricted contexts.
    }
  },
  removeItem: (name: string): void => {
    try {
      window.localStorage.removeItem(name);
    } catch {
      // Ignore storage errors on cleanup.
    }
  },
};

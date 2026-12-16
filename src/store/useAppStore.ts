import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { APP_STORAGE_KEY, safeLocalStorage } from "@/services/storage";
import type { UserRole } from "@/types";

interface AppState {
  activeRole: UserRole;
  sidebarCollapsed: boolean;
  setActiveRole: (role: UserRole) => void;
  toggleSidebarCollapsed: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      activeRole: "partner",
      sidebarCollapsed: false,
      setActiveRole: (role) => set({ activeRole: role }),
      toggleSidebarCollapsed: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
    }),
    {
      name: APP_STORAGE_KEY,
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (state) => ({
        activeRole: state.activeRole,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
    },
  ),
);

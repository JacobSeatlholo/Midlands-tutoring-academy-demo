"use client";

/**
 * Production Zustand store.
 *
 * Differs from the demo store in one important way: the **server is now the
 * source of truth** for the user and their learners. This store only holds
 * ephemeral UI state — the signed-in user (mirrored from NextAuth for the
 * client), the active learner id, and the current view.
 *
 * The active learner id is also written to a cookie (`mta-active-learner`) so
 * server route handlers (/api/tutor/*) can resolve the grade without an extra
 * round-trip. See getSessionUser() in lib/auth.ts.
 */

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type Role = "PARENT" | "TEACHER" | "ADMIN";
export type View = "LANDING" | "PORTAL";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  province?: string | null;
}

export interface LearnerProfile {
  id: string;
  name: string;
  grade: string; // "R" | "1".."12"
}

interface AppState {
  user: AuthUser | null;
  learners: LearnerProfile[];
  activeLearnerId: string | null;
  view: View;
  // hydration flag — components can wait on this to avoid SSR flash
  hydrated: boolean;
  setUser: (user: AuthUser | null) => void;
  setLearners: (learners: LearnerProfile[]) => void;
  setActiveLearner: (id: string) => void;
  addLearner: (l: LearnerProfile) => void;
  removeLearner: (id: string) => void;
  updateLearner: (id: string, patch: Partial<LearnerProfile>) => void;
  setView: (v: View) => void;
  logout: () => void;
}

function setLearnerCookie(id: string | null) {
  if (typeof document === "undefined") return;
  document.cookie = `mta-active-learner=${id ?? ""}; Path=/; Max-Age=${60 * 60 * 24 * 30}; SameSite=Lax`;
}

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      user: null,
      learners: [],
      activeLearnerId: null,
      view: "LANDING",
      hydrated: false,
      setUser: (user) =>
        set({ user, view: user ? "PORTAL" : "LANDING" }),
      setLearners: (learners) =>
        set((s) => ({
          learners,
          activeLearnerId:
            s.activeLearnerId && learners.some((l) => l.id === s.activeLearnerId)
              ? s.activeLearnerId
              : learners[0]?.id ?? null,
        })),
      setActiveLearner: (id) => {
        setLearnerCookie(id);
        set({ activeLearnerId: id });
      },
      addLearner: (l) =>
        set((s) => ({ learners: [...s.learners, l] })),
      removeLearner: (id) =>
        set((s) => {
          const learners = s.learners.filter((l) => l.id !== id);
          const activeLearnerId =
            s.activeLearnerId === id ? learners[0]?.id ?? null : s.activeLearnerId;
          setLearnerCookie(activeLearnerId);
          return { learners, activeLearnerId };
        }),
      updateLearner: (id, patch) =>
        set((s) => ({
          learners: s.learners.map((l) => (l.id === id ? { ...l, ...patch } : l)),
        })),
      setView: (v) => set({ view: v }),
      logout: () => {
        setLearnerCookie(null);
        set({ user: null, learners: [], activeLearnerId: null, view: "LANDING" });
      },
    }),
    {
      name: "mta-store",
      storage: createJSONStorage(() => localStorage),
      // Persist only the active learner id + view — never the user object
      // (NextAuth owns auth; mirroring it here risks stale sessions).
      partialize: (s) => ({ activeLearnerId: s.activeLearnerId, view: s.view }),
      onRehydrateStorage: () => (state) => {
        if (state) state.hydrated = true;
      },
    },
  ),
);

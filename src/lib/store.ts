"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Role = "PARENT" | "TEACHER" | "ADMIN";
export type View = "LANDING" | "PORTAL";

export interface LearnerProfile {
  id: string;
  name: string;
  grade: string; // "R" | "1".."12"
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  province?: string | null;
  phone?: string | null;
}

interface AppState {
  user: AuthUser | null;
  token: string | null;
  learners: LearnerProfile[]; // multi-kid profiles for one parent account
  activeLearnerId: string | null;
  view: View;
  setUser: (user: AuthUser, token: string) => void;
  logout: () => void;
  addLearner: (name: string, grade: string) => void;
  removeLearner: (id: string) => void;
  setActiveLearner: (id: string) => void;
  updateLearnerGrade: (id: string, grade: string) => void;
  renameLearner: (id: string, name: string) => void;
  setView: (v: View) => void;
}

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      learners: [],
      activeLearnerId: null,
      view: "LANDING",
      setUser: (user, token) => {
        // If parent and no learners yet, seed a default learner profile
        const existing = get().learners;
        const learners =
          user.role === "PARENT" && existing.length === 0
            ? [{ id: `l_${user.id}`, name: "Learner 1", grade: "8" }]
            : existing;
        set({
          user,
          token,
          learners,
          activeLearnerId:
            user.role === "PARENT"
              ? get().activeLearnerId ?? learners[0]?.id ?? null
              : null,
          view: "PORTAL",
        });
      },
      logout: () =>
        set({
          user: null,
          token: null,
          learners: [],
          activeLearnerId: null,
          view: "LANDING",
        }),
      addLearner: (name, grade) => {
        const id = `l_${Date.now()}`;
        const learner = { id, name, grade };
        set((s) => ({
          learners: [...s.learners, learner],
          activeLearnerId: s.activeLearnerId ?? id,
        }));
      },
      removeLearner: (id) =>
        set((s) => {
          const learners = s.learners.filter((l) => l.id !== id);
          return {
            learners,
            activeLearnerId:
              s.activeLearnerId === id ? learners[0]?.id ?? null : s.activeLearnerId,
          };
        }),
      setActiveLearner: (id) => set({ activeLearnerId: id }),
      updateLearnerGrade: (id, grade) =>
        set((s) => ({
          learners: s.learners.map((l) => (l.id === id ? { ...l, grade } : l)),
        })),
      renameLearner: (id, name) =>
        set((s) => ({
          learners: s.learners.map((l) => (l.id === id ? { ...l, name } : l)),
        })),
      setView: (v) => set({ view: v }),
    }),
    { name: "mta-demo-store" }
  )
);

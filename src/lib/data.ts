"use client";

// Client-side data manager — works on any static host (Vercel, Netlify, GitHub Pages).
// Loads the academy's seed data from /seed-data.json on first visit, then layers
// any user-generated uploads and network enquiries on top from localStorage.
// This is intentionally simple — it's a demo, not a production backend.

import { useEffect, useState } from "react";

export interface SeedResource {
  id: string;
  title: string;
  description: string;
  type: string; // WORKSHEET | NOTES | PAST_PAPER | QUIZ | VIDEO
  grade: string; // "R" | "1".."12"
  topic: string;
  uploadedBy: string;
  isOfficial: boolean;
  fileSizeKb?: number;
  createdAt?: string;
}

export interface TeacherFile {
  id: string;
  title: string;
  description?: string;
  fileName: string;
  fileType: string;
  fileSizeKb: number;
  dataUrl: string; // base64 data URL
  grade: string;
  uploadedBy: string;
  createdAt: string;
}

export interface NetworkLead {
  id: string;
  name: string;
  province: string;
  city: string;
  phone: string;
  message: string;
  createdAt: string;
}

export interface DemoUser {
  id: string;
  email: string;
  password: string;
  name: string;
  role: "PARENT" | "TEACHER" | "ADMIN";
  province: string;
  phone: string | null;
}

interface SeedData {
  version: number;
  resources: SeedResource[];
  teacherFiles: TeacherFile[];
  networkLeads: NetworkLead[];
  demoUsers: DemoUser[];
}

const SEED_URL = "/seed-data.json";
const LS_USER_UPLOADS = "mta-teacher-uploads";
const LS_NETWORK_LEADS = "mta-network-leads";

let cachedSeed: SeedData | null = null;

async function loadSeed(): Promise<SeedData> {
  if (cachedSeed) return cachedSeed;
  const res = await fetch(SEED_URL);
  if (!res.ok) throw new Error("Failed to load seed data");
  cachedSeed = (await res.json()) as SeedData;
  return cachedSeed;
}

function readLS<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(key) ?? "[]") as T[];
  } catch {
    return [];
  }
}

function writeLS<T>(key: string, items: T[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(items));
}

// --- Resources ----------------------------------------------------

export async function fetchResources(opts: { grade?: string; type?: string; topic?: string } = {}) {
  const seed = await loadSeed();
  const userUploads = readLS<TeacherFile>(LS_USER_UPLOADS);
  const allFiles = [...userUploads, ...seed.teacherFiles];

  const grade = opts.grade && opts.grade !== "ALL" ? opts.grade : null;
  const type = opts.type && opts.type !== "ALL" ? opts.type : null;
  const topic = opts.topic && opts.topic !== "ALL" ? opts.topic : null;

  const resources = seed.resources.filter((r) => {
    if (grade && r.grade !== grade) return false;
    if (type && r.type !== type) return false;
    if (topic && r.topic !== topic) return false;
    return true;
  });

  const teacherFiles = allFiles.filter((f) => {
    if (grade && f.grade !== grade) return false;
    return true;
  });

  return { resources, teacherFiles, total: resources.length + teacherFiles.length };
}

// --- Teacher uploads ---------------------------------------------

export async function uploadTeacherFile(payload: {
  title: string;
  description?: string;
  grade: string;
  uploadedBy: string;
  fileName: string;
  fileType: string;
  fileSizeKb: number;
  dataUrl: string;
}): Promise<TeacherFile> {
  const file: TeacherFile = {
    id: `user-tf-${Date.now()}`,
    title: payload.title,
    description: payload.description,
    fileName: payload.fileName,
    fileType: payload.fileType,
    fileSizeKb: payload.fileSizeKb,
    dataUrl: payload.dataUrl,
    grade: payload.grade,
    uploadedBy: payload.uploadedBy,
    createdAt: new Date().toISOString(),
  };
  const uploads = readLS<TeacherFile>(LS_USER_UPLOADS);
  uploads.unshift(file);
  writeLS(LS_USER_UPLOADS, uploads);
  return file;
}

// --- Network leads -----------------------------------------------

export async function fetchNetworkLeads() {
  const seed = await loadSeed();
  const userLeads = readLS<NetworkLead>(LS_NETWORK_LEADS);
  const all = [...userLeads, ...seed.networkLeads];
  const provinceCounts: Record<string, number> = {};
  for (const l of all) {
    provinceCounts[l.province] = (provinceCounts[l.province] ?? 0) + 1;
  }
  return { leads: all, provinceCounts, total: all.length };
}

export async function submitNetworkLead(payload: {
  name: string;
  province: string;
  city: string;
  phone: string;
  message: string;
}): Promise<NetworkLead> {
  const lead: NetworkLead = {
    id: `user-nl-${Date.now()}`,
    name: payload.name,
    province: payload.province,
    city: payload.city,
    phone: payload.phone,
    message: payload.message,
    createdAt: new Date().toISOString(),
  };
  const leads = readLS<NetworkLead>(LS_NETWORK_LEADS);
  leads.unshift(lead);
  writeLS(LS_NETWORK_LEADS, leads);
  return lead;
}

// --- Auth (demo) --------------------------------------------------

export type AuthedUser = Omit<DemoUser, "password">;

export async function loginUser(email: string, password: string, role: "PARENT" | "TEACHER", province?: string): Promise<{ user: AuthedUser; token: string }> {
  const seed = await loadSeed();
  const normalized = email.trim().toLowerCase();
  const existing = seed.demoUsers.find((u) => u.email === normalized);
  if (existing) {
    if (existing.password !== password && password.length < 4) {
      throw new Error("Invalid credentials.");
    }
    const { password: _pw, ...user } = existing;
    return { user, token: `demo-${existing.id}` };
  }
  // No matching demo account — auto-create a parent/teacher for the demo
  if (password.length < 4) {
    throw new Error("Password must be at least 4 characters.");
  }
  const newUser: AuthedUser = {
    id: `user-u-${Date.now()}`,
    email: normalized,
    name: normalized.split("@")[0],
    role: role === "TEACHER" ? "TEACHER" : "PARENT",
    province: province ?? "KwaZulu-Natal",
    phone: null,
  };
  return { user: newUser, token: `demo-${newUser.id}` };
}

// --- React hook for fetching seed data reactively -----------------

export function useSeedData() {
  const [data, setData] = useState<SeedData | null>(null);
  const [error, setError] = useState<Error | null>(null);
  useEffect(() => {
    let mounted = true;
    loadSeed()
      .then((d) => mounted && setData(d))
      .catch((e) => mounted && setError(e instanceof Error ? e : new Error(String(e))));
    return () => {
      mounted = false;
    };
  }, []);
  return { data, error };
}

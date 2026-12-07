/**
 * DeepTutor bridge client — server-only.
 *
 * Talks to the `deeptutor-bridge` FastAPI sidecar (see deeptutor-bridge/main.py)
 * over HTTP + SSE. All calls happen inside Next.js API route handlers so the
 * bridge URL and shared secret never reach the browser.
 *
 * This module is imported only by `app/api/tutor/*/route.ts`. Mark it
 * server-only so a accidental client import fails the build.
 */

import "server-only";
import type {
  SessionRequest,
  SessionResponse,
  TurnRequest,
  TurnEvent,
  QuizResponse,
  MasteryPathResponse,
  Capability,
  Grade,
} from "./types";
import { getPersona } from "./personas";

const BRIDGE_URL = process.env.DEEPTUTOR_BRIDGE_URL ?? "http://127.0.0.1:3782";
const BRIDGE_TOKEN = process.env.DEEPTUTOR_BRIDGE_TOKEN; // shared secret for the bridge

function headers(): HeadersInit {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (BRIDGE_TOKEN) h.Authorization = `Bearer ${BRIDGE_TOKEN}`;
  return h;
}

async function bridgeFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BRIDGE_URL}${path}`, {
    ...init,
    headers: { ...headers(), ...(init?.headers ?? {}) },
    // Bridge calls can be slow (LLM generation) — never cache at the fetch layer.
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`bridge ${path} → ${res.status}: ${body.slice(0, 200)}`);
  }
  return res.json() as Promise<T>;
}

/**
 * Create (or resume) a DeepTutor session for a learner.
 * Maps the academy grade → persona + KB before calling the bridge.
 */
export async function createSession(req: SessionRequest): Promise<SessionResponse> {
  const persona = getPersona(req.grade);
  return bridgeFetch<SessionResponse>("/v1/sessions", {
    method: "POST",
    body: JSON.stringify({
      capability: req.capability,
      grade: req.grade,
      topic: req.topic,
      knowledge_base_id: req.knowledgeBaseId ?? persona.knowledgeBaseId,
      persona: persona.persona,
      directive: persona.directive,
      reasoning_effort: persona.reasoningEffort,
      // Namespace DeepTutor sessions per learner so siblings don't collide.
      owner: `learner:${req.learnerId}`,
      pinned: req.pinned ?? [],
    }),
  });
}

/**
 * Stream a tutor turn as an async iterator of TurnEvent.
 *
 * The bridge responds with `text/event-stream` (SSE). We parse the stream
 * incrementally so the UI can render tokens as they arrive. This runs in the
 * Next.js API route and is piped to the browser via a ReadableStream.
 */
export async function* streamTurn(
  req: TurnRequest,
  signal?: AbortSignal,
): AsyncGenerator<TurnEvent> {
  const res = await fetch(`${BRIDGE_URL}/v1/sessions/${encodeURIComponent(req.sessionId)}/turn`, {
    method: "POST",
    headers: { ...headers(), Accept: "text/event-stream" },
    body: JSON.stringify({ message: req.message, references: req.references ?? [] }),
    signal,
    cache: "no-store",
  });
  if (!res.ok || !res.body) {
    throw new Error(`bridge turn → ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      // SSE frames are separated by blank lines. Each frame is one or more
      // `field: value` lines; we only care about `data:` lines.
      let sep: number;
      while ((sep = buffer.indexOf("\n\n")) !== -1) {
        const frame = buffer.slice(0, sep);
        buffer = buffer.slice(sep + 2);
        const dataLines = frame
          .split("\n")
          .filter((l) => l.startsWith("data:"))
          .map((l) => l.slice(5).trimStart());
        if (dataLines.length === 0) continue;
        const payload = dataLines.join("\n");
        try {
          yield JSON.parse(payload) as TurnEvent;
        } catch {
          // Ignore malformed frames — the bridge guarantees well-formed JSON.
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

/** Generate a quiz for a grade + topic (non-streaming). */
export async function generateQuiz(
  grade: Grade,
  topic: string,
  learnerId: string,
  count = 5,
): Promise<QuizResponse> {
  return bridgeFetch<QuizResponse>("/v1/quiz", {
    method: "POST",
    body: JSON.stringify({
      grade,
      topic,
      owner: `learner:${learnerId}`,
      count,
      knowledge_base_id: getPersona(grade).knowledgeBaseId,
    }),
  });
}

/** Fetch a learner's mastery path (computed by DeepTutor's mastery state). */
export async function getMasteryPath(
  grade: Grade,
  learnerId: string,
): Promise<MasteryPathResponse> {
  const qs = new URLSearchParams({ grade, owner: `learner:${learnerId}` });
  return bridgeFetch<MasteryPathResponse>(`/v1/mastery?${qs.toString()}`);
}

/** Health check — used by the /api/health route and Vercel deploy checks. */
export async function bridgeHealth(): Promise<{ ok: boolean; deeptutor?: string }> {
  try {
    return await bridgeFetch<{ ok: boolean; deeptutor?: string }>("/v1/health");
  } catch {
    return { ok: false };
  }
}

/** Convenience: which capabilities are available for a grade. */
export function capabilitiesForGrade(grade: Grade): Capability[] {
  // Re-exported here so API routes can import a single module.
  const { capabilitiesForGrade: f } = require("./personas");
  return f(grade);
}

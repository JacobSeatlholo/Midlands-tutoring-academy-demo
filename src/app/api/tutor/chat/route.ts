/**
 * POST /api/tutor/chat
 *
 * Streams a DeepTutor tutoring turn back to the browser as SSE.
 *
 * Request body: { message: string, capability?: Capability, topic?: string,
 *                 sessionId?: string, resourceId?: string }
 *
 * Auth: requires a signed-in PARENT or TEACHER. The active learner's grade
 * drives the persona + CAPS knowledge base. Teachers act on behalf of a grade
 * they pick (for live, in-lesson tutoring).
 *
 * The browser reads this with the fetch Streaming API / EventSource polyfill
 * and renders tokens incrementally in <TutorPanel/>.
 */

import { NextRequest } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { createSession, streamTurn } from "@/lib/deeptutor/client";
import type { Capability, TurnEvent } from "@/lib/deeptutor/types";
import { capabilitiesForGrade } from "@/lib/deeptutor/personas";

export const runtime = "nodejs"; // SSE streaming needs the Node runtime
export const dynamic = "force-dynamic";

const Body = z.object({
  message: z.string().min(1).max(4000),
  capability: z
    .enum([
      "chat", "ask_questions", "deep_solve", "deep_research", "visualize",
      "math_animator", "mastery_path", "immersive_reading", "audio_overview",
    ])
    .optional(),
  topic: z.string().max(80).optional(),
  sessionId: z.string().max(120).optional(),
  resourceId: z.string().max(120).optional(), // pinned reference for this turn
});

function sse(event: TurnEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`;
}

export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return new Response(JSON.stringify({ error: parsed.error.flatten() }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
  const { message, capability, topic, sessionId, resourceId } = parsed.data;

  const session = await getSessionUser();
  if (!session) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const grade = session.activeLearner?.grade ?? "8";
  const learnerId = session.activeLearner?.id ?? session.user.id;
  const cap: Capability = capability ?? "chat";

  // Validate the capability is appropriate for the learner's grade band.
  if (!capabilitiesForGrade(grade).includes(cap)) {
    return new Response(
      JSON.stringify({ error: `${cap} is not available for Grade ${grade}.` }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }

  // Resolve or create the DeepTutor session.
  let sid = sessionId;
  if (!sid) {
    try {
      const s = await createSession({
        capability: cap,
        grade,
        topic,
        learnerId,
        pinned: resourceId ? [{ kind: "file", id: resourceId }] : [],
      });
      sid = s.sessionId;
    } catch (err) {
      return new Response(
        JSON.stringify({ error: "Tutor unavailable. Please try again." }),
        { status: 502, headers: { "Content-Type": "application/json" } },
      );
    }
  }

  // Stream the turn back as SSE. The browser pipes `data:` frames into the UI.
  const abort = new AbortController();
  req.signal.addEventListener("abort", () => abort.abort());

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      try {
        for await (const ev of streamTurn({ sessionId: sid, message, references: resourceId ? [{ kind: "file", id: resourceId }] : [] }, abort.signal)) {
          controller.enqueue(encoder.encode(sse(ev)));
        }
      } catch (err) {
        controller.enqueue(
          encoder.encode(sse({ type: "error", message: "The tutor stopped responding. Please retry." })),
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      // Surface the session id so the client can persist it for resume.
      "X-Tutor-Session": sid,
    },
  });
}

/**
 * POST /api/tutor/solve
 *
 * Step-by-step worked solution. Wraps DeepTutor's `deep_solve` capability,
 * streamed as SSE (worked solutions are long; streaming keeps the UI lively).
 *
 * Request body: { problem: string, sessionId?: string, resourceId?: string }
 */

import { NextRequest } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { createSession, streamTurn } from "@/lib/deeptutor/client";
import type { TurnEvent } from "@/lib/deeptutor/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({
  problem: z.string().min(1).max(4000),
  sessionId: z.string().max(120).optional(),
  resourceId: z.string().max(120).optional(),
});

function sse(event: TurnEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`;
}

export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const session = await getSessionUser();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const grade = session.activeLearner?.grade ?? "8";
  const learnerId = session.activeLearner?.id ?? session.user.id;

  let sid = parsed.data.sessionId;
  if (!sid) {
    try {
      const s = await createSession({
        capability: "deep_solve",
        grade,
        learnerId,
        pinned: parsed.data.resourceId ? [{ kind: "file", id: parsed.data.resourceId }] : [],
      });
      sid = s.sessionId;
    } catch {
      return Response.json({ error: "Solver unavailable." }, { status: 502 });
    }
  }

  const abort = new AbortController();
  req.signal.addEventListener("abort", () => abort.abort());

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      try {
        for await (const ev of streamTurn(
          { sessionId: sid, message: parsed.data.problem,
            references: parsed.data.resourceId ? [{ kind: "file", id: parsed.data.resourceId }] : [] },
          abort.signal,
        )) {
          controller.enqueue(encoder.encode(sse(ev)));
        }
      } catch {
        controller.enqueue(encoder.encode(sse({ type: "error", message: "The solver stopped. Please retry." })));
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
      "X-Tutor-Session": sid,
    },
  });
}

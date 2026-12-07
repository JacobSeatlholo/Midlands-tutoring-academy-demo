/**
 * POST /api/tutor/quiz
 *
 * Generates a CAPS-aligned practice quiz for the active learner's grade + topic.
 * Non-streaming (returns JSON). Used by the "Practice" tab in the tutor panel.
 */

import { NextRequest } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { generateQuiz } from "@/lib/deeptutor/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({
  topic: z.string().min(1).max(80),
  count: z.number().int().min(1).max(10).optional(),
});

export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const session = await getSessionUser();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const grade = session.activeLearner?.grade ?? "8";
  const learnerId = session.activeLearner?.id ?? session.user.id;

  try {
    const quiz = await generateQuiz(grade, parsed.data.topic, learnerId, parsed.data.count ?? 5);
    return Response.json(quiz);
  } catch {
    return Response.json({ error: "Quiz generation failed. Please try again." }, { status: 502 });
  }
}

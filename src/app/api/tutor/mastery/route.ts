/**
 * GET /api/tutor/mastery
 *
 * Returns the active learner's personalised mastery path — a graph of topics
 * with current mastery (0-1) and recommended next steps. Computed by
 * DeepTutor's mastery state from the learner's quiz + chat history.
 *
 * Rendered as the "Mastery path" tab in <TutorPanel/> and also surfaced on the
 * parent portal dashboard.
 */

import { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getMasteryPath } from "@/lib/deeptutor/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest) {
  const session = await getSessionUser();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "PARENT" && session.user.role !== "TEACHER") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const grade = session.activeLearner?.grade ?? "8";
  const learnerId = session.activeLearner?.id ?? session.user.id;

  try {
    const path = await getMasteryPath(grade, learnerId);
    return Response.json(path);
  } catch {
    // If the bridge is down or the learner has no history yet, return an empty
    // path so the UI can render a friendly "start your first quiz" state.
    return Response.json({ sessionId: "", learnerId, grade, nodes: [] });
  }
}

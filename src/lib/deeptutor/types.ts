/**
 * DeepTutor integration — shared types.
 *
 * These mirror the contract exposed by the `deeptutor-bridge` FastAPI sidecar
 * (see deeptutor-bridge/main.py). The bridge wraps DeepTutor's CLI/SDK
 * (`deeptutor run <capability> --format json` NDJSON stream) and re-exposes it
 * as clean REST + SSE endpoints the Next.js app can call.
 *
 * Why a bridge? DeepTutor's public docs document the CLI NDJSON contract and
 * the Python SDK (`DeepTutorApp.start_turn`), but do not enumerate the exact
 * HTTP/SSE TutorBot endpoints. The bridge gives us a stable, typed surface we
 * control, so the academy app never depends on DeepTutor internals that may
 * change between releases.
 */

/** DeepTutor capabilities mapped to academy learning needs. */
export type Capability =
  | "chat" // conversational tutor (default)
  | "ask_questions" // generate practice questions
  | "deep_solve" // step-by-step worked solutions
  | "deep_research" // curriculum / topic deep dives (teacher use)
  | "visualize" // visual explanation of a concept
  | "math_animator" // animated maths (functions, geometry)
  | "mastery_path" // personalised study plan per learner
  | "immersive_reading" // guided reading of an uploaded worksheet/note
  | "audio_overview"; // audio summary (accessibility / mobile)

/** A learner's grade in the South African CAPS system (R = Reception, 1-12). */
export type Grade = "R" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "11" | "12";

/** A reference attached to a single turn (file, chat history, KB section, etc.). */
export interface TurnReference {
  kind: "file" | "kb" | "section" | "notebook";
  id: string; // resource id from the academy library
  label?: string;
}

/** Payload to create or resume a DeepTutor session for one learner. */
export interface SessionRequest {
  capability: Capability;
  grade: Grade;
  /** Topic slug, e.g. "algebra", "trigonometry", "fractions". Optional. */
  topic?: string;
  /** Academy knowledge-base id (e.g. "caps-grade-8") the tutor must ground in. */
  knowledgeBaseId?: string;
  /** Learner id from the academy DB — used to namespace DeepTutor sessions. */
  learnerId: string;
  /** Pinned references that apply to every turn in this session. */
  pinned?: TurnReference[];
}

export interface SessionResponse {
  sessionId: string;
  capability: Capability;
  grade: Grade;
  knowledgeBaseId?: string;
  createdAt: string;
}

/** A single message in a tutor conversation. */
export interface TutorMessage {
  id: string;
  sessionId: string;
  role: "user" | "tutor" | "system";
  content: string;
  /** DeepTutor may emit rendered HTML (visualize / math_animator modes). */
  html?: string;
  /** Citations back into the academy KB / uploaded worksheet. */
  citations?: { refId: string; label: string; locator?: string }[];
  createdAt: string;
}

/** A user turn submitted to the tutor. */
export interface TurnRequest {
  sessionId: string;
  message: string;
  /** One-turn-only references (the DeepTutor "+" menu model). */
  references?: TurnReference[];
}

/** Events streamed over SSE from POST /v1/sessions/:id/turn. */
export type TurnEvent =
  | { type: "content"; delta: string }
  | { type: "html"; html: string }
  | { type: "citation"; refId: string; label: string; locator?: string }
  | { type: "tool_call"; name: string; args?: string }
  | { type: "tool_result"; name: string; summary?: string }
  | { type: "error"; message: string }
  | { type: "done"; messageId: string };

/** A generated quiz question. */
export interface QuizQuestion {
  id: string;
  prompt: string;
  /** For MCQ; empty for open-ended / calculation questions. */
  options?: string[];
  /** Index into options for MCQ, or null. */
  answerIndex: number | null;
  /** Worked solution (revealed after the learner answers). */
  solution: string;
  /** Topic tag for mastery tracking. */
  topic: string;
  /** Difficulty 1-5, calibrated to the learner's grade. */
  difficulty: number;
}

export interface QuizResponse {
  quizId: string;
  grade: Grade;
  topic: string;
  questions: QuizQuestion[];
}

/** A mastery path node — one step in a personalised study plan. */
export interface MasteryNode {
  id: string;
  topic: string;
  /** Current mastery 0-1 (from DeepTutor's mastery state). */
  mastery: number;
  status: "not-started" | "in-progress" | "mastered" | "needs-review";
  /** Recommended next capability + resource. */
  recommendation?: { capability: Capability; resourceId?: string };
}

export interface MasteryPathResponse {
  sessionId: string;
  learnerId: string;
  grade: Grade;
  nodes: MasteryNode[];
}

"""
DeepTutor bridge — a thin FastAPI sidecar that exposes a clean REST + SSE
contract to the Midlands Tutoring Academy Next.js app.

Why this exists
---------------
DeepTutor's public docs document the `deeptutor run <capability> --format json`
NDJSON stream and the Python SDK (`DeepTutorApp.start_turn`), but do not
enumerate the exact HTTP/SSE TutorBot endpoints. Rather than couple the academy
app to DeepTutor internals that may change between releases, this bridge wraps
the documented CLI contract and re-exposes it as stable, typed endpoints the
Next.js app can call.

Endpoints
---------
GET  /v1/health                       — bridge + DeepTutor liveness
POST /v1/sessions                     — create / resume a DeepTutor session
POST /v1/sessions/{sid}/turn          — stream a turn as SSE (text/event-stream)
POST /v1/quiz                         — generate a CAPS-aligned quiz (non-stream)
GET  /v1/mastery                      — fetch a learner's mastery path

Auth
----
A shared bearer token (DEEPTUTOR_BRIDGE_TOKEN). The Next.js app sets it; the
bridge verifies it. In production put both behind the same private network
(Vercel private network / Fly.io sidecar) so the token is defence-in-depth.

Run
---
    uvicorn main:app --host 0.0.0.0 --port 3783

Or via the included Dockerfile (the compose file runs DeepTutor on 3782 and
this bridge on 3783).
"""

from __future__ import annotations

import asyncio
import json
import os
import shlex
import uuid
from typing import Any, AsyncGenerator

from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

DEEPTUTOR_BIN = os.getenv("DEEPTUTOR_BIN", "deeptutor")
DEEPTUTOR_HOME = os.getenv("DEEPTUTOR_HOME", "/data/deeptutor")
BRIDGE_TOKEN = os.getenv("DEEPTUTOR_BRIDGE_TOKEN", "")
# Sessions created here are ephemeral; DeepTutor owns its own session store
# keyed by the session_id it prints. We keep a tiny map for resume + health.
_SESSIONS: dict[str, dict[str, Any]] = {}

app = FastAPI(title="Midlands ↔ DeepTutor bridge", version="1.0.0")

# The Next.js app and this bridge live on different origins in dev.
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("BRIDGE_CORS_ORIGINS", "*").split(","),
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


def _check_auth(authorization: str | None) -> None:
    if BRIDGE_TOKEN:
        if not authorization or not authorization.startswith("Bearer "):
            raise HTTPException(401, "missing bearer token")
        if authorization.split(" ", 1)[1] != BRIDGE_TOKEN:
            raise HTTPException(403, "bad token")


class SessionBody(BaseModel):
    capability: str
    grade: str
    topic: str | None = None
    knowledge_base_id: str
    persona: str
    directive: str
    reasoning_effort: str = "medium"
    owner: str  # learner:<id> — namespaces DeepTutor's multi-user data tree
    pinned: list[dict[str, Any]] = Field(default_factory=list)


class TurnBody(BaseModel):
    message: str
    references: list[dict[str, Any]] = Field(default_factory=list)


class QuizBody(BaseModel):
    grade: str
    topic: str
    owner: str
    count: int = 5
    knowledge_base_id: str


async def _run_deeptutor(args: list[str]) -> AsyncGenerator[dict[str, Any], None]:
    """Run `deeptutor run ...` and yield parsed NDJSON events.

    DeepTutor streams one JSON object per line tagged with session_id, e.g.
    {"event":"content","delta":"To factorise ...","session_id":"abc"}
    We normalise to the academy's TurnEvent shape and yield each.
    """
    env = {
        **os.environ,
        "DEEPTUTOR_HOME": DEEPTUTOR_HOME,
        # DeepTutor reads provider keys from data/user/settings/*.json — those
        # are mounted into the container, never passed through the model.
    }
    cmd = [DEEPTUTOR_BIN, "run", *args, "--format", "json"]
    proc = await asyncio.create_subprocess_exec(
        *cmd,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
        env=env,
    )
    assert proc.stdout is not None
    try:
        while True:
            line = await proc.stdout.readline()
            if not line:
                break
            line = line.strip()
            if not line:
                continue
            try:
                obj = json.loads(line)
            except json.JSONDecodeError:
                continue
            yield _normalise_event(obj)
        await proc.wait()
    finally:
        if proc.returncode is None:
            proc.kill()


def _normalise_event(obj: dict[str, Any]) -> dict[str, Any]:
    """Map DeepTutor's NDJSON event schema onto the academy TurnEvent union."""
    kind = obj.get("event") or obj.get("type") or ""
    if kind in ("content", "delta", "message"):
        return {"type": "content", "delta": obj.get("delta") or obj.get("content") or ""}
    if kind in ("html", "render"):
        return {"type": "html", "html": obj.get("html") or obj.get("content") or ""}
    if kind in ("citation", "cite"):
        return {"type": "citation", "refId": obj.get("ref_id", ""), "label": obj.get("label", "")}
    if kind == "tool_call":
        return {"type": "tool_call", "name": obj.get("name", ""), "args": obj.get("args")}
    if kind == "tool_result":
        return {"type": "tool_result", "name": obj.get("name", ""), "summary": obj.get("summary")}
    if kind == "done":
        return {"type": "done", "messageId": obj.get("message_id", str(uuid.uuid4()))}
    if kind == "error":
        return {"type": "error", "message": obj.get("message", "unknown error")}
    # Unknown event → pass through as content so nothing is silently dropped.
    return {"type": "content", "delta": json.dumps(obj)}


@app.get("/v1/health")
async def health() -> dict[str, Any]:
    # Probe DeepTutor without blocking: `deeptutor --version` is cheap.
    try:
        proc = await asyncio.create_subprocess_exec(
            DEEPTUTOR_BIN, "--version",
            stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE,
            env={**os.environ, "DEEPTUTOR_HOME": DEEPTUTOR_HOME},
        )
        out, _ = await asyncio.wait_for(proc.communicate(), timeout=4)
        version = out.decode().strip()
        return {"ok": True, "deeptutor": version}
    except Exception as exc:  # noqa: BLE001
        return {"ok": False, "error": str(exc)}


@app.post("/v1/sessions")
async def create_session(body: SessionBody, authorization: str | None = Header(None)) -> dict[str, Any]:
    _check_auth(authorization)
    sid = f"mta-{uuid.uuid4().hex[:16]}"
    _SESSIONS[sid] = {
        "capability": body.capability,
        "grade": body.grade,
        "topic": body.topic,
        "knowledge_base_id": body.knowledge_base_id,
        "persona": body.persona,
        "owner": body.owner,
        "pinned": body.pinned,
    }
    return {"sessionId": sid, "capability": body.capability, "grade": body.grade,
            "knowledgeBaseId": body.knowledge_base_id, "createdAt": _now()}


@app.post("/v1/sessions/{sid}/turn")
async def turn(sid: str, body: TurnBody, request: Request, authorization: str | None = Header(None)):
    _check_auth(authorization)
    sess = _SESSIONS.get(sid)
    if not sess:
        raise HTTPException(404, "unknown session")

    # Build the CLI invocation. `--session` chains turns in DeepTutor's own
    # session store so context persists across the academy's requests.
    args = [
        sess["capability"],
        body.message,
        "--kb", sess["knowledge_base_id"],
        "--persona", sess["persona"],
        "--session", sid,
        "--owner", sess["owner"],
    ]
    if sess.get("topic"):
        args += ["--topic", sess["topic"]]

    async def gen() -> AsyncGenerator[bytes, None]:
        async for ev in _run_deeptutor(args):
            yield f"data: {json.dumps(ev)}\n\n".encode()
            if ev.get("type") == "done":
                break
        yield b"data: " + json.dumps({"type": "done", "messageId": str(uuid.uuid4())}).encode() + b"\n\n"

    return StreamingResponse(gen(), media_type="text/event-stream")


@app.post("/v1/quiz")
async def quiz(body: QuizBody, authorization: str | None = Header(None)) -> dict[str, Any]:
    _check_auth(authorization)
    args = [
        "ask_questions",
        f"Generate {body.count} CAPS Grade {body.grade} {body.topic} questions.",
        "--kb", body.knowledge_base_id,
        "--owner", body.owner,
        "--format", "json",
    ]
    # Collect the full NDJSON stream then parse the final structured payload.
    chunks: list[str] = []
    async for ev in _run_deeptutor(args):
        if ev["type"] == "content":
            chunks.append(ev["delta"])
    raw = "".join(chunks)
    questions = _parse_quiz(raw, body.topic, body.grade)
    return {"quizId": str(uuid.uuid4()), "grade": body.grade, "topic": body.topic, "questions": questions}


def _parse_quiz(raw: str, topic: str, grade: str) -> list[dict[str, Any]]:
    """Best-effort parse of DeepTutor's ask_questions output into structured Qs.

    DeepTutor can return structured JSON when asked; we try JSON first and fall
    back to a tolerant split on numbered questions. The academy client treats
    missing options as open-ended.
    """
    try:
        parsed = json.loads(raw)
        if isinstance(parsed, list):
            return parsed
        if isinstance(parsed, dict) and "questions" in parsed:
            return parsed["questions"]
    except json.JSONDecodeError:
        pass
    # Fallback: split on "1." "2." markers — keeps the feature working even if
    # the model emits prose. Mark each as open-ended.
    parts = raw.strip().split(r"\n(?=\d+\.)")
    qs = []
    for i, part in enumerate(parts[:5], 1):
        clean = part.strip()
        if not clean:
            continue
        qs.append({
            "id": str(uuid.uuid4()),
            "prompt": clean,
            "options": [],
            "answerIndex": None,
            "solution": "",
            "topic": topic,
            "difficulty": 3,
        })
    return qs


@app.get("/v1/mastery")
async def mastery(grade: str, owner: str, authorization: str | None = Header(None)) -> dict[str, Any]:
    _check_auth(authorization)
    args = ["mastery_path", f"Show the mastery path for Grade {grade}.", "--owner", owner, "--format", "json"]
    chunks: list[str] = []
    async for ev in _run_deeptutor(args):
        if ev["type"] == "content":
            chunks.append(ev["delta"])
    try:
        parsed = json.loads("".join(chunks))
        nodes = parsed.get("nodes") if isinstance(parsed, dict) else parsed
        return {"sessionId": "", "learnerId": owner, "grade": grade,
                "nodes": nodes if isinstance(nodes, list) else []}
    except json.JSONDecodeError:
        return {"sessionId": "", "learnerId": owner, "grade": grade, "nodes": []}


def _now() -> str:
    from datetime import datetime, timezone
    return datetime.now(timezone.utc).isoformat()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "3783")))

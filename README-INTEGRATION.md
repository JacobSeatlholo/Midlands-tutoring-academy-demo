# Midlands Tutoring Academy → Production + DeepTutor integration

This package is a **drop-in reference implementation** for taking the demo to
production and wiring in [DeepTutor](https://github.com/HKUDS/DeepTutor) as the
AI maths tutor. Every file is production-shaped and idiomatic to the existing
Next.js 16 + TypeScript + shadcn/ui codebase.

The companion **architecture document** (`Midlands_Production_Ready_Integration_Plan.pdf`)
explains the why, the phased roadmap, the risk model, and POPIA compliance.
This README is the *how*.

---

## 0. What's in the box

```
src/lib/deeptutor/
  types.ts            shared contract (capabilities, sessions, events, quiz, mastery)
  personas.ts         Grade R–12 → persona + CAPS knowledge-base + reasoning effort
  client.ts           server-only bridge client (createSession, streamTurn, ...)
src/app/api/tutor/
  chat/route.ts       POST — streaming chat tutor (SSE)
  quiz/route.ts       POST — generate a CAPS quiz
  solve/route.ts      POST — streaming step-by-step solver (SSE)
  mastery/route.ts    GET  — learner mastery path
src/components/mta/
  TutorPanel.tsx      the embedded grade-aware AI tutor (Chat/Practice/Solve/Mastery)
src/lib/
  auth.ts             NextAuth v4 (bcrypt JWT) + getSessionUser() helper
  db.ts               Prisma client singleton
  store.ts            production Zustand (server source of truth + active-learner cookie)
prisma/
  schema.prisma       Postgres schema: real auth, Learner, TutorSession, Mastery…
deeptutor-bridge/
  main.py             FastAPI sidecar: clean REST+SSE over DeepTutor's CLI/SDK
  Dockerfile
  requirements.txt
docker-compose.yml    Next + Postgres + DeepTutor + bridge (local dev)
.env.example          every env var you need
```

---

## 1. Apply the production foundation (Phase 0–1)

1. **Install deps**
   ```bash
   bun add next-auth@4 bcryptjs @prisma/client
   bun add -D prisma
   ```
2. **Replace `prisma/schema.prisma`** with the one in this package, then:
   ```bash
   npx prisma migrate dev --name prod_auth_and_deeptutor
   ```
3. **Provision Postgres** — Vercel Postgres, Supabase, or Neon. Put the
   `DATABASE_URL` in `.env.local` (copy from `.env.example`).
4. **Wire NextAuth** — create `src/app/api/auth/[...nextauth]/route.ts`:
   ```ts
   import NextAuth from "next-auth";
   import { authOptions } from "@/lib/auth";
   const handler = NextAuth(authOptions);
   export { handler as GET, handler as POST };
   ```
   Add `<SessionProvider>` in `layout.tsx`, and replace `LoginModal`'s
   `loginUser()` call with `signIn("credentials", { email, password,
   redirect: false })`.
5. **Migrate learners server-side** — replace the client-only learner profiles
   in `store.ts` with the version in this package (it fetches learners from the
   DB and sets the `mta-active-learner` cookie so route handlers know the grade).
6. **Move teacher uploads off localStorage** — the new `Resource.objectKey` +
   `S3_*` / `BLOB_READ_WRITE_TOKEN` env replaces the base64 `dataUrl` field.
   Add an upload route that streams to Blob/S3 and writes a `Resource` row.
7. **Seed prod accounts** with hashed passwords (write `scripts/seed-prod.ts`
   using `hashPassword()` from `auth.ts`). Delete `public/seed-data.json`'s
   `demoUsers` (plaintext passwords) and the auto-create branch in `data.ts`.

At this point the demo is production-grade: real auth, Postgres, file storage,
no PII in localStorage.

---

## 2. Stand up DeepTutor + the bridge (Phase 2)

DeepTutor is a Python + RAG runtime; it can't run on Vercel. Run it on a
long-lived host and let Vercel call it.

### Local
```bash
cd integration-code
docker compose up postgres deeptutor bridge
# In another shell, run the Next.js app:
bun dev   # http://localhost:3000
```

### Production hosting for DeepTutor + bridge
Pick **one** of:
- **Fly.io / Railway** — deploy `deeptutor-bridge/Dockerfile`; run DeepTutor as
  a separate process/container on the same private network. Cheapest path.
- **A small VPS** (Hetzner RX20 ~R150/mo) — `docker compose up -d deeptutor
  bridge` behind Caddy/Tailscale. Most control.
- **Render / Northflank** — managed containers with a private service URL.

Mount DeepTutor's provider keys under `/app/data/user/settings/*.json`
(DeepTutor's own convention — keys never pass through the model). Set
`DEEPTUTOR_BRIDGE_TOKEN` to a long random value on **both** the bridge and
Vercel.

Set in Vercel:
```
DEEPTUTOR_BRIDGE_URL=https://bridge.your-host.tld
DEEPTUTOR_BRIDGE_TOKEN=<same value>
```

### Build the CAPS knowledge bases
DeepTutor grounds answers in a KB. For each grade, ingest Mr. Ashiq's existing
worksheets/notes (the current `seed-data.json` resources) into a KB named
`caps-grade-<N>`:
```bash
deeptutor kb create caps-grade-8
deeptutor kb ingest caps-grade-8 ./caps/grade-8/*.pdf
```
The `personas.ts` `knowledgeBaseId` fields already point at these names.

---

## 3. Wire the tutor into the portals (Phase 2)

1. Drop `TutorPanel.tsx` into `src/components/mta/`.
2. Render it inside `ParentPortal` (under the materials list) and
   `TeacherPortal` (a "Tutor a learner live" card).
3. The panel reads the active learner's grade from the store and picks the
   right persona + capabilities automatically — no extra wiring.

```tsx
// in ParentPortal.tsx, after the materials <section>:
import { TutorPanel } from "./TutorPanel";
// ...
<section className="mt-10">
  <h2 className="text-sm font-semibold text-mta-blue-deep uppercase tracking-wider">
    AI tutor — powered by DeepTutor
  </h2>
  <div className="mt-3"><TutorPanel /></div>
</section>
```

---

## 4. Verify

- `GET /api/health` should report bridge + DeepTutor up (add this route calling
  `bridgeHealth()`).
- Sign in as a parent, pick a Grade 8 learner, open the tutor, ask
  *"factorise x² + 7x + 12"*. You should see a streaming, CAPS-grounded answer.
- Switch the learner to Grade R and confirm the persona + available tabs change.
- Generate a quiz and complete it; the Mastery tab should populate.

---

## 5. Phase 3+ (see the PDF for detail)

- POPIA: encrypt learner PII at rest (`PII_ENCRYPTION_KEY`), data-subject
  access/deletion endpoints, retention policy on `NetworkLead`.
- Observability: Sentry + Posthog; redact PII before send.
- Rate limiting + abuse: per-learner daily turn cap, Upstash rate limit on
  `/api/tutor/*`.
- Admin tools: lead pipeline, mastery export, content KB refresh.
- Mobile: PWA + offline-cached worksheets (`immersive_reading` + `audio_overview`).

---

## Notes & assumptions

- DeepTutor's public docs document the **CLI NDJSON** contract and **Python SDK**
  most clearly; the exact HTTP/SSE TutorBot endpoints aren't enumerated. The
  bridge therefore wraps the CLI (`deeptutor run <capability> --format json`)
  and re-exposes a stable SSE surface. If DeepTutor publishes its HTTP/SSE
  endpoints, the bridge can be slimmed to a thin proxy — the Next.js app and
  `types.ts` contract stay unchanged.
- The deploy key fingerprint you provided (SHA256:PZvI2/SmWWdcEb+6ksEmalrSQFsJEpiZ79ePEcujEjo)
  identifies a key whose *public* half is in `download/` of the repo. The
  private half is needed to push; only your sandbox/CI has it. Apply these
  files from your dev machine that has the private key, then `git push`.

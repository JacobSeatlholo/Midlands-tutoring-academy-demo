"use client";

/**
 * <TutorPanel/> — the DeepTutor-powered AI tutor, embedded in the parent and
 * teacher portals. Grade-aware: the active learner's grade drives the persona,
 * available capabilities, and CAPS knowledge base.
 *
 * Tabs: Chat (streaming), Practice (quiz), Solve (step-by-step), Mastery (path).
 *
 * Talks to /api/tutor/* (which proxy to the DeepTutor bridge server-side).
 * The browser never sees the bridge URL or any API keys.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles, Send, Loader2, MessageSquare, ListChecks, Calculator,
  Route, BookOpen, RefreshCw, CheckCircle2, XCircle, ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import ReactMarkdown from "react-markdown";
import { useApp } from "@/lib/store";
import { capabilitiesForGrade } from "@/lib/deeptutor/personas";
import type { Capability, MasteryNode, QuizQuestion, TurnEvent } from "@/lib/deeptutor/types";
import { toast } from "sonner";

const CAP_LABELS: Record<Capability, string> = {
  chat: "Chat tutor",
  ask_questions: "Practice quiz",
  deep_solve: "Step-by-step solver",
  deep_research: "Deep research",
  visualize: "Visualise",
  math_animator: "Animation",
  mastery_path: "Mastery path",
  immersive_reading: "Guided reading",
  audio_overview: "Audio summary",
};

const CAP_ICON: Record<Capability, typeof MessageSquare> = {
  chat: MessageSquare, ask_questions: ListChecks, deep_solve: Calculator,
  deep_research: BookOpen, visualize: Sparkles, math_animator: Sparkles,
  mastery_path: Route, immersive_reading: BookOpen, audio_overview: Sparkles,
};

interface Msg { role: "user" | "tutor"; content: string; html?: string }

export function TutorPanel() {
  const user = useApp((s) => s.user);
  const learners = useApp((s) => s.learners);
  const activeLearnerId = useApp((s) => s.activeLearnerId);
  const activeLearner = learners.find((l) => l.id === activeLearnerId) ?? learners[0];

  const grade = activeLearner?.grade ?? "8";
  const caps = capabilitiesForGrade(grade);

  const [tab, setTab] = useState<Capability>("chat");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [topic, setTopic] = useState("General");
  const scrollRef = useRef<HTMLDivElement>(null);

  // Practice tab state
  const [quiz, setQuiz] = useState<QuizQuestion[] | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [loadingQuiz, setLoadingQuiz] = useState(false);

  // Mastery tab state
  const [mastery, setMastery] = useState<MasteryNode[] | null>(null);

  // Reset conversation when the learner (and therefore grade) changes.
  useEffect(() => {
    setMessages([]); setSessionId(null); setQuiz(null); setMastery(null);
  }, [activeLearnerId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const sendChat = useCallback(async () => {
    if (!input.trim() || streaming) return;
    const message = input.trim();
    setInput("");
    setMessages((m) => [...m, { role: "user", content: message }]);
    setStreaming(true);
    // Placeholder tutor message we append deltas to.
    setMessages((m) => [...m, { role: "tutor", content: "" }]);

    try {
      const res = await fetch("/api/tutor/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, capability: tab, topic, sessionId }),
      });
      if (!res.ok) throw new Error("Tutor unavailable");
      const sid = res.headers.get("X-Tutor-Session");
      if (sid) setSessionId(sid);

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let i: number;
        while ((i = buf.indexOf("\n\n")) !== -1) {
          const frame = buf.slice(0, i); buf = buf.slice(i + 2);
          const data = frame.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trimStart()).join("\n");
          if (!data) continue;
          let ev: TurnEvent;
          try { ev = JSON.parse(data) } catch { continue }
          if (ev.type === "content") {
            setMessages((m) => {
              const copy = [...m];
              copy[copy.length - 1] = { ...copy[copy.length - 1], content: copy[copy.length - 1].content + ev.delta };
              return copy;
            });
          } else if (ev.type === "html") {
            setMessages((m) => {
              const copy = [...m];
              copy[copy.length - 1] = { ...copy[copy.length - 1], html: ev.html };
              return copy;
            });
          } else if (ev.type === "error") {
            toast.error(ev.message);
          }
        }
      }
    } catch {
      toast.error("Couldn't reach the tutor. Please retry.");
    } finally {
      setStreaming(false);
    }
  }, [input, streaming, tab, topic, sessionId]);

  async function loadQuiz() {
    setLoadingQuiz(true);
    try {
      const res = await fetch("/api/tutor/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, count: 5 }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setQuiz(data.questions);
      setAnswers({}); setRevealed({});
    } catch {
      toast.error("Couldn't generate the quiz.");
    } finally {
      setLoadingQuiz(false);
    }
  }

  async function loadMastery() {
    try {
      const res = await fetch("/api/tutor/mastery");
      if (!res.ok) throw new Error();
      const data = await res.json();
      setMastery(data.nodes);
    } catch {
      toast.error("Couldn't load the mastery path.");
    }
  }

  useEffect(() => { if (tab === "mastery_path" && mastery === null) loadMastery() }, [tab]);

  const score = quiz ? quiz.filter((q) => revealed[q.id] && answers[q.id] === q.answerIndex).length : 0;

  return (
    <Card className="border-mta-blue/15 overflow-hidden">
      {/* Header */}
      <div className="mta-gradient p-5 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="size-5 text-mta-gold" />
            <div>
              <div className="text-xs font-semibold uppercase tracking-widest text-white/80">
                DeepTutor · AI maths tutor
              </div>
              <div className="text-lg font-bold">
                {activeLearner ? `${activeLearner.name} · Grade ${grade}` : `Mr. Ashiq · Grade ${grade}`}
              </div>
            </div>
          </div>
          <Select value={topic} onValueChange={setTopic}>
            <SelectTrigger className="w-36 h-8 border-white/30 bg-white/10 text-white"><SelectValue /></SelectTrigger>
            <SelectContent>
              {["General", "Algebra", "Geometry", "Trigonometry", "Calculus", "Probability", "Financial maths"].map((t) => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as Capability)} className="p-4">
        <TabsList className="grid w-full grid-cols-4 bg-mta-cream">
          <TabsTrigger value="chat" className="data-[state=active]:bg-mta-blue data-[state=active]:text-white"><MessageSquare className="size-3.5" /> Chat</TabsTrigger>
          <TabsTrigger value="ask_questions" className="data-[state=active]:bg-mta-blue data-[state=active]:text-white"><ListChecks className="size-3.5" /> Practice</TabsTrigger>
          <TabsTrigger value="deep_solve" className="data-[state=active]:bg-mta-blue data-[state=active]:text-white"><Calculator className="size-3.5" /> Solve</TabsTrigger>
          <TabsTrigger value="mastery_path" className="data-[state=active]:bg-mta-blue data-[state=active]:text-white"><Route className="size-3.5" /> Mastery</TabsTrigger>
        </TabsList>

        {/* CHAT */}
        <TabsContent value="chat" className="mt-4">
          <div ref={scrollRef} className="h-72 overflow-y-auto mta-scroll rounded-lg bg-mta-cream/40 p-3 space-y-3">
            {messages.length === 0 ? (
              <div className="grid h-full place-items-center text-center text-sm text-muted-foreground">
                <div>
                  <Sparkles className="mx-auto size-7 text-mta-blue/40" />
                  <p className="mt-2">Ask anything for Grade {grade} {topic !== "General" && `· ${topic}`}.</p>
                  <p className="text-xs">Answers are grounded in Mr. Ashiq's CAPS materials.</p>
                </div>
              </div>
            ) : messages.map((m, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm ${
                  m.role === "user" ? "bg-mta-blue text-white" : "bg-white border border-mta-blue/15"
                }`}>
                  {m.html ? <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: m.html }} /> : (
                    <ReactMarkdown>{m.content || (streaming && i === messages.length - 1 ? "…" : "")}</ReactMarkdown>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); sendChat() }} className="mt-3 flex gap-2">
            <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder={`Ask the Grade ${grade} tutor…`}
              disabled={streaming} className="border-mta-blue/20" />
            <Button type="submit" disabled={streaming || !input.trim()} className="bg-mta-red hover:bg-mta-red-deep">
              {streaming ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
            </Button>
          </form>
        </TabsContent>

        {/* PRACTICE */}
        <TabsContent value="ask_questions" className="mt-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">{topic} · Grade {grade} · {quiz ? `${score}/${quiz.length} correct` : "No quiz yet"}</p>
            <Button onClick={loadQuiz} disabled={loadingQuiz} size="sm" className="bg-mta-blue hover:bg-mta-blue-deep">
              {loadingQuiz ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} New quiz
            </Button>
          </div>
          <ScrollArea className="mt-3 h-72 pr-3">
            <div className="space-y-4">
              {quiz?.map((q, i) => (
                <Card key={q.id} className="p-3 border-mta-blue/15">
                  <p className="text-sm font-medium">{i + 1}. {q.prompt}</p>
                  <div className="mt-2 space-y-1.5">
                    {q.options?.map((opt, oi) => {
                      const chosen = answers[q.id] === oi;
                      const correct = q.answerIndex === oi;
                      const show = revealed[q.id];
                      return (
                        <button key={oi} disabled={show}
                          onClick={() => setAnswers((a) => ({ ...a, [q.id]: oi }))}
                          className={`flex w-full items-center gap-2 rounded-md border px-3 py-1.5 text-left text-sm ${
                            show ? (correct ? "border-mta-blue bg-mta-blue/10" : chosen ? "border-mta-red bg-mta-red/10" : "border-mta-blue/15") :
                            chosen ? "border-mta-red bg-mta-red/5" : "border-mta-blue/15 hover:bg-mta-blue/5"
                          }`}>
                          {show && correct && <CheckCircle2 className="size-4 text-mta-blue" />}
                          {show && !correct && chosen && <XCircle className="size-4 text-mta-red" />}
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                  {revealed[q.id] && (
                    <div className="mt-2 rounded-md bg-mta-cream/60 p-2 text-xs text-muted-foreground">
                      <span className="font-semibold text-mta-blue-deep">Solution: </span>{q.solution}
                    </div>
                  )}
                  {!revealed[q.id] && answers[q.id] !== undefined && (
                    <Button size="sm" variant="ghost" className="mt-1 h-7 text-mta-red"
                      onClick={() => setRevealed((r) => ({ ...r, [q.id]: true }))}>Reveal answer <ChevronRight className="size-3" /></Button>
                  )}
                </Card>
              ))}
              {!quiz && <div className="grid place-items-center py-10 text-sm text-muted-foreground">Tap "New quiz" to generate 5 CAPS-aligned questions.</div>}
            </div>
          </ScrollArea>
        </TabsContent>

        {/* SOLVE */}
        <TabsContent value="deep_solve" className="mt-4">
          <SolveTab grade={grade} />
        </TabsContent>

        {/* MASTERY */}
        <TabsContent value="mastery_path" className="mt-4">
          <div className="space-y-2">
            {mastery === null ? (
              <div className="grid place-items-center py-10"><Loader2 className="size-6 animate-spin text-mta-blue/60" /></div>
            ) : mastery.length === 0 ? (
              <div className="rounded-lg border border-dashed border-mta-blue/30 bg-white/50 p-8 text-center text-sm text-muted-foreground">
                <Route className="mx-auto size-8 text-mta-blue/40" />
                <p className="mt-2">Complete a quiz to unlock your personalised mastery path.</p>
              </div>
            ) : mastery.map((n) => (
              <Card key={n.id} className="flex items-center gap-3 p-3 border-mta-blue/15">
                <div className="grid size-10 place-items-center rounded-full bg-mta-blue/10 text-mta-blue-deep font-bold">
                  {Math.round(n.mastery * 100)}%
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium">{n.topic}</div>
                  <div className="text-xs text-muted-foreground">{n.status.replace("-", " ")}</div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-mta-blue/10">
                    <div className="h-full rounded-full bg-mta-blue" style={{ width: `${n.mastery * 100}%` }} />
                  </div>
                </div>
                {n.recommendation && (
                  <Button size="sm" variant="outline" className="border-mta-red/40 text-mta-red"
                    onClick={() => setTab(n.recommendation!.capability)}>
                    {CAP_LABELS[n.recommendation.capability]}
                  </Button>
                )}
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </Card>
  );
}

/** Step-by-step solver sub-tab — reuses the chat stream but is framed as "solve this problem". */
function SolveTab({ grade }: { grade: string }) {
  const [problem, setProblem] = useState("");
  const [solution, setSolution] = useState("");
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  async function solve() {
    if (!problem.trim() || busy) return;
    setBusy(true); setSolution("");
    try {
      const res = await fetch("/api/tutor/solve", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problem }),
      });
      if (!res.ok) throw new Error();
      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let i: number;
        while ((i = buf.indexOf("\n\n")) !== -1) {
          const frame = buf.slice(0, i); buf = buf.slice(i + 2);
          const data = frame.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trimStart()).join("\n");
          if (!data) continue;
          try { const ev = JSON.parse(data) as TurnEvent; if (ev.type === "content") setSolution((s) => s + ev.delta) } catch {}
        }
      }
    } catch {
      toast.error("Solver unavailable.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <form onSubmit={(e) => { e.preventDefault(); solve() }} className="flex gap-2">
        <Input value={problem} onChange={(e) => setProblem(e.target.value)}
          placeholder="e.g. Solve 2x² + 5x - 3 = 0 by factorisation" className="border-mta-blue/20" />
        <Button type="submit" disabled={busy || !problem.trim()} className="bg-mta-red hover:bg-mta-red-deep">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Calculator className="size-4" />} Solve
        </Button>
      </form>
      <div ref={ref} className="mt-3 h-72 overflow-y-auto mta-scroll rounded-lg bg-mta-cream/40 p-3">
        {solution ? <div className="prose prose-sm max-w-none"><ReactMarkdown>{solution}</ReactMarkdown></div> :
          <div className="grid h-full place-items-center text-center text-sm text-muted-foreground">
            <div><Calculator className="mx-auto size-7 text-mta-blue/40" /><p className="mt-2">Paste any Grade {grade} problem for a full worked solution.</p></div>
          </div>}
      </div>
    </div>
  );
}

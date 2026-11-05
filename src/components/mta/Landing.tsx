"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight, Award, Users, Globe2, Sparkles, BookOpen, Calculator,
  GraduationCap, Quote, MapPin, Send, Loader2, Star, CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Logo } from "./Logo";
import { NetworkMapLive } from "./NetworkMap";
import { submitNetworkLead } from "@/lib/data";
import { toast } from "sonner";

const PROVINCES = [
  "KwaZulu-Natal", "Gauteng", "Western Cape", "Eastern Cape", "Free State",
  "Mpumalanga", "Limpopo", "North West", "Northern Cape",
];

const GRADE_BANDS = [
  { band: "Foundation", grades: "Grade R – 3", focus: "Number sense, shapes, money, time", icon: Sparkles, iconColor: "text-mta-blue", bgDecor: "bg-mta-blue" },
  { band: "Intermediate", grades: "Grade 4 – 6", focus: "Fractions, decimals, geometry, data", icon: Calculator, iconColor: "text-mta-red", bgDecor: "bg-mta-red" },
  { band: "Senior", grades: "Grade 7 – 9", focus: "Algebra, exponents, ratio, probability", icon: BookOpen, iconColor: "text-mta-blue-deep", bgDecor: "bg-mta-blue-deep" },
  { band: "FET", grades: "Grade 10 – 12", focus: "Functions, trig, calculus, financial maths", icon: GraduationCap, iconColor: "text-mta-red-deep", bgDecor: "bg-mta-red-deep" },
];

const TESTIMONIALS = [
  { name: "Priya N.", city: "Pietermaritzburg", grade: "Grade 11", quote: "Mr. Ashiq took my daughter from 47% to 78% in two terms. The portal means I just pick Grade 11 and only see what she needs." },
  { name: "Sipho D.", city: "Mthatha (Eastern Cape)", grade: "Grade 9", quote: "We're four hours from PMB but the online worksheets arrive on my phone every week. Network tutoring at its best." },
  { name: "Lerato M.", city: "Pretoria (Gauteng)", grade: "Grade 11", quote: "A friend in KZN told me about Midlands. I signed up and my son gets the same materials her son gets. Brilliant." },
  { name: "Fatima A.", city: "Durban North", grade: "Grade R & 4", quote: "Two kids, one account. I switch between Grade R and Grade 4 in one tap. The system shows only what each child needs." },
];

const STATS = [
  { label: "Years tutoring", value: "15+", icon: Award },
  { label: "Learners reached", value: "1 200+", icon: Users },
  { label: "Provinces served", value: "9", icon: Globe2 },
  { label: "Avg. improvement", value: "+27%", icon: Star },
];

interface LandingProps {
  onLoginClick: () => void;
}

export function Landing({ onLoginClick }: LandingProps) {
  const [contact, setContact] = useState({ name: "", province: "KwaZulu-Natal", city: "", phone: "", message: "" });
  const [submitting, setSubmitting] = useState(false);

  async function submitContact(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await submitNetworkLead(contact);
      toast.success("Thank you! Mr. Ashiq will be in touch shortly.");
      setContact({ name: "", province: "KwaZulu-Natal", city: "", phone: "", message: "" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 mta-pattern opacity-[0.35]" />
        <div className="absolute inset-0 bg-gradient-to-b from-white/0 via-white/30 to-background" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 pt-16 pb-20 md:pt-24 md:pb-28">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="inline-flex items-center gap-2 rounded-full bg-mta-red/10 px-3 py-1 text-xs font-semibold text-mta-red">
                <Sparkles className="size-3.5" />
                Led by Mr. Ashiq — Midlands, KZN
              </div>
              <h1 className="mt-5 text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.05] tracking-tight">
                Maths tuition that <span className="mta-text-gradient">moves with your child</span>.
              </h1>
              <p className="mt-5 max-w-xl text-base sm:text-lg text-muted-foreground leading-relaxed">
                One login for the whole family. Pick a grade — see only the
                worksheets, notes and past papers that match it. Built for South
                African parents from KZN to Limpopo.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <Button onClick={onLoginClick} size="lg" className="bg-mta-red hover:bg-mta-red-deep text-white h-12 px-7">
                  Enter the portal <ArrowRight className="size-4" />
                </Button>
                <a href="#programs" className="inline-flex">
                  <Button size="lg" variant="outline" className="h-12 px-7 border-mta-blue/30 text-mta-blue-deep hover:bg-mta-blue/5">
                    Explore the programs
                  </Button>
                </a>
              </div>
              <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-4">
                {STATS.map((s) => (
                  <div key={s.label}>
                    <s.icon className="size-5 text-mta-red" />
                    <div className="mt-1.5 text-2xl font-bold text-mta-blue-deep">{s.value}</div>
                    <div className="text-xs text-muted-foreground">{s.label}</div>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="relative"
            >
              <div className="relative mx-auto max-w-sm">
                <div className="mta-float absolute -inset-4 rounded-[2.5rem] bg-gradient-to-br from-mta-blue/20 to-mta-red/20 blur-2xl" />
                <div className="relative rounded-[2rem] bg-white p-6 shadow-2xl shadow-mta-blue/15 border border-mta-blue/10">
                  <div className="flex items-center justify-between">
                    <Logo size={56} />
                    <span className="rounded-full bg-mta-cream px-3 py-1 text-[0.65rem] font-semibold text-mta-blue-deep">
                      Demo preview
                    </span>
                  </div>
                  <div className="mt-5 rounded-2xl bg-mta-cream/60 p-4">
                    <div className="text-xs font-semibold text-mta-red uppercase tracking-wider">Step 1 · Pick a grade</div>
                    <div className="mt-3 grid grid-cols-4 gap-2">
                      {["R", "4", "8", "11"].map((g) => (
                        <div
                          key={g}
                          className={`rounded-lg border p-3 text-center text-sm font-semibold ${
                            g === "8"
                              ? "border-mta-red bg-mta-red/10 text-mta-red"
                              : "border-mta-blue/15 bg-white text-mta-blue-deep"
                          }`}
                        >
                          G{g}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="mt-4">
                    <div className="text-xs font-semibold text-mta-red uppercase tracking-wider">Step 2 · See only that grade</div>
                    <div className="mt-2 space-y-2">
                      {[
                        { t: "Algebra Basics — Notes", g: "Grade 8" },
                        { t: "Exponents — Practice", g: "Grade 8" },
                        { t: "Geometry of Triangles", g: "Grade 8" },
                      ].map((r) => (
                        <div
                          key={r.t}
                          className="flex items-center gap-3 rounded-lg border border-mta-blue/15 bg-white p-3"
                        >
                          <div className="grid size-9 place-items-center rounded-md bg-mta-blue/10">
                            <BookOpen className="size-4 text-mta-blue" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="truncate text-sm font-medium">{r.t}</div>
                            <div className="text-[0.7rem] text-muted-foreground">{r.g}</div>
                          </div>
                          <ArrowRight className="size-4 text-mta-blue/40" />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="border-t border-mta-blue/10 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-20 grid gap-12 lg:grid-cols-2 items-center">
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <div className="text-xs font-semibold uppercase tracking-widest text-mta-red">About the academy</div>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-mta-blue-deep">
              Fifteen years of Mr. Ashiq helping Midlands families crack the maths problem.
            </h2>
            <p className="mt-5 text-muted-foreground leading-relaxed">
              What started as one-on-one lessons in a Pietermaritzburg living room
              has grown into a structured academy supporting learners from Grade R
              to Grade 12 — in person and online, across all nine provinces.
              Mr. Ashiq personally vets every worksheet and video that goes onto
              the portal, so parents always know their child is working with
              curriculum-aligned, exam-ready material.
            </p>
            <ul className="mt-6 space-y-3">
              {[
                "CAPS-aligned worksheets, notes, quizzes and past papers",
                "Grade-specific filtering — one account, multiple children",
                "Teachers can drop in their own materials from any device",
                "Built-in network so families outside KZN can find us",
              ].map((point) => (
                <li key={point} className="flex items-start gap-3">
                  <CheckCircle2 className="size-5 text-mta-red shrink-0 mt-0.5" />
                  <span className="text-sm text-foreground">{point}</span>
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="relative"
          >
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-4">
                <div className="rounded-2xl bg-mta-blue p-6 text-white shadow-lg">
                  <Award className="size-7 text-mta-gold" />
                  <div className="mt-4 text-3xl font-bold">15+</div>
                  <div className="text-xs text-white/80">years of tutoring</div>
                </div>
                <div className="rounded-2xl bg-mta-red p-6 text-white shadow-lg">
                  <Users className="size-7 text-white/90" />
                  <div className="mt-4 text-3xl font-bold">1 200+</div>
                  <div className="text-xs text-white/85">learners supported</div>
                </div>
              </div>
              <div className="space-y-4 pt-8">
                <div className="rounded-2xl bg-mta-cream p-6 shadow-sm border border-mta-blue/10">
                  <Globe2 className="size-7 text-mta-blue" />
                  <div className="mt-4 text-3xl font-bold text-mta-blue-deep">9</div>
                  <div className="text-xs text-muted-foreground">provinces reached</div>
                </div>
                <div className="rounded-2xl bg-mta-blue-deep p-6 text-white shadow-lg">
                  <Star className="size-7 text-mta-gold" />
                  <div className="mt-4 text-3xl font-bold">+27%</div>
                  <div className="text-xs text-white/80">avg. grade improvement</div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* PROGRAMS */}
      <section id="programs" className="border-t border-mta-blue/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-20">
          <div className="text-center max-w-2xl mx-auto">
            <div className="text-xs font-semibold uppercase tracking-widest text-mta-red">Programs</div>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-mta-blue-deep">
              Every grade, every term, every topic.
            </h2>
            <p className="mt-3 text-muted-foreground">
              Midlands Tutoring Academy covers the full South African maths
              journey — from number sense in Grade R to calculus in matric.
            </p>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {GRADE_BANDS.map((band, i) => (
              <motion.div
                key={band.band}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.05 }}
                className="group relative overflow-hidden rounded-2xl border border-mta-blue/15 bg-white p-6 transition-shadow hover:shadow-xl hover:shadow-mta-blue/10"
              >
                <div className={`absolute -right-8 -top-8 size-24 rounded-full opacity-10 ${band.bgDecor} transition-transform group-hover:scale-150`} />
                <band.icon className={`size-8 ${band.iconColor}`} strokeWidth={1.6} />
                <div className={`mt-4 text-xs font-semibold uppercase tracking-wider ${band.iconColor}`}>
                  {band.band}
                </div>
                <h3 className="mt-1 text-xl font-bold text-foreground">{band.grades}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{band.focus}</p>
                <Button
                  onClick={onLoginClick}
                  variant="link"
                  className={`mt-4 p-0 h-auto ${band.iconColor} hover:no-underline`}
                >
                  See materials <ArrowRight className="size-3.5" />
                </Button>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* NETWORK EFFECT */}
      <section id="network" className="border-t border-mta-blue/10 bg-mta-cream">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-20">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="text-xs font-semibold uppercase tracking-widest text-mta-red">Network effect</div>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-mta-blue-deep leading-tight">
                Outside the province? Midlands finds you anyway.
              </h2>
              <p className="mt-4 text-muted-foreground leading-relaxed">
                A referral, a YouTube link, a friend in KZN — the network brings
                families from every corner of South Africa into the portal. Each
                new enquiry makes the network stronger, so the next parent
                searching for "maths tutor KZN" finds Midlands Tutoring Academy
                first.
              </p>
              <div className="mt-6 rounded-xl bg-white p-4 border border-mta-blue/15">
                <div className="flex items-center gap-2 text-xs font-semibold text-mta-blue-deep">
                  <MapPin className="size-4 text-mta-red" /> Live enquiries
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  Every dot on the map is a real family that found us this term —
                  proving the network effect works for the academy.
                </p>
              </div>
            </div>
            <div className="lg:col-span-8">
              <NetworkMapLive />
            </div>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section id="testimonials" className="border-t border-mta-blue/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-20">
          <div className="text-center max-w-2xl mx-auto">
            <div className="text-xs font-semibold uppercase tracking-widest text-mta-red">Parent stories</div>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-mta-blue-deep">
              Real families. Real grade jumps.
            </h2>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-2">
            {TESTIMONIALS.map((t, i) => (
              <motion.div
                key={t.name}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.05 }}
                className="rounded-2xl border border-mta-blue/15 bg-white p-6 shadow-sm"
              >
                <Quote className="size-7 text-mta-red/40" />
                <p className="mt-3 text-base text-foreground leading-relaxed">"{t.quote}"</p>
                <div className="mt-5 flex items-center gap-3">
                  <div className="grid size-10 place-items-center rounded-full bg-mta-blue text-white font-bold text-sm">
                    {t.name.charAt(0)}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-foreground">{t.name}</div>
                    <div className="text-xs text-muted-foreground">{t.city} · {t.grade}</div>
                  </div>
                  <div className="ml-auto flex gap-0.5">
                    {Array.from({ length: 5 }).map((_, j) => (
                      <Star key={j} className="size-3.5 fill-mta-gold text-mta-gold" />
                    ))}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT / NETWORK FORM */}
      <section id="contact" className="border-t border-mta-blue/10 bg-mta-blue-deep text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-20 grid gap-12 lg:grid-cols-2">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-mta-gold">Get in touch</div>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold">
              Add your family to the Midlands network.
            </h2>
            <p className="mt-4 text-white/75 leading-relaxed max-w-md">
              Whether you're around the corner in PMB or three provinces away in
              Polokwane, drop your details and Mr. Ashiq will personally reach
              out with a plan for your child's grade.
            </p>
            <div className="mt-8 space-y-3">
              {[
                { icon: MapPin, label: "Midlands Centre, Pietermaritzburg, KZN" },
                { icon: Users, label: "In-person & online — all 9 provinces" },
                { icon: GraduationCap, label: "Grade R to Grade 12 — Maths only" },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-3 text-sm">
                  <item.icon className="size-4 text-mta-gold shrink-0" />
                  <span className="text-white/85">{item.label}</span>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={submitContact} className="rounded-2xl bg-white p-6 text-foreground shadow-2xl">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="c-name" className="text-xs font-semibold text-mta-blue-deep">Your name</Label>
                <Input
                  id="c-name"
                  required
                  value={contact.name}
                  onChange={(e) => setContact({ ...contact, name: e.target.value })}
                  placeholder="e.g. Thandiwe M."
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-mta-blue-deep">Province</Label>
                <select
                  value={contact.province}
                  onChange={(e) => setContact({ ...contact, province: e.target.value })}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs focus-visible:border-ring focus-visible:ring-ring/50"
                >
                  {PROVINCES.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="c-city" className="text-xs font-semibold text-mta-blue-deep">City / suburb</Label>
                <Input
                  id="c-city"
                  value={contact.city}
                  onChange={(e) => setContact({ ...contact, city: e.target.value })}
                  placeholder="e.g. Pinetown"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="c-phone" className="text-xs font-semibold text-mta-blue-deep">Phone</Label>
                <Input
                  id="c-phone"
                  required
                  value={contact.phone}
                  onChange={(e) => setContact({ ...contact, phone: e.target.value })}
                  placeholder="+27 82 000 0000"
                  type="tel"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="c-msg" className="text-xs font-semibold text-mta-blue-deep">Tell us about your child</Label>
                <Textarea
                  id="c-msg"
                  required
                  value={contact.message}
                  onChange={(e) => setContact({ ...contact, message: e.target.value })}
                  placeholder="Grade, struggles, goals…"
                  rows={3}
                />
              </div>
            </div>
            <Button
              type="submit"
              disabled={submitting}
              className="mt-5 w-full bg-mta-red hover:bg-mta-red-deep text-white h-11"
            >
              {submitting ? <><Loader2 className="size-4 animate-spin" /> Sending…</> : <><Send className="size-4" /> Send to Mr. Ashiq</>}
            </Button>
          </form>
        </div>
      </section>
    </main>
  );
}

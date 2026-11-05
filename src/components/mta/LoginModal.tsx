"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, LogIn, GraduationCap, BookOpen, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "./Logo";
import { useApp } from "@/lib/store";
import { loginUser } from "@/lib/data";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Props {
  open: boolean;
  onClose: () => void;
}

const PROVINCES = [
  "KwaZulu-Natal", "Gauteng", "Western Cape", "Eastern Cape", "Free State",
  "Mpumalanga", "Limpopo", "North West", "Northern Cape",
];

export function LoginModal({ open, onClose }: Props) {
  const [mode, setMode] = useState<"PARENT" | "TEACHER">("PARENT");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [province, setProvince] = useState("KwaZulu-Natal");
  const [loading, setLoading] = useState(false);
  const setUser = useApp((s) => s.setUser);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await loginUser(email, password, mode, province);
      setUser(result.user, result.token);
      toast.success(`Welcome, ${result.user.name}!`);
      onClose();
      setEmail("");
      setPassword("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(role: "PARENT" | "TEACHER") {
    setMode(role);
    if (role === "PARENT") {
      setEmail("parent@midlands.co.za");
      setPassword("parent123");
    } else {
      setEmail("ashiq@midlands.co.za");
      setPassword("ashiq123");
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 grid place-items-center bg-mta-blue-deep/60 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: "spring", duration: 0.3 }}
            className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mta-gradient p-6 text-white">
              <div className="flex items-start justify-between">
                <Logo size={48} textClassName="text-white" className="[&_div:first-child]:text-white" />
                <button
                  onClick={onClose}
                  className="grid size-8 place-items-center rounded-full bg-white/15 hover:bg-white/25"
                  aria-label="Close login"
                >
                  <X className="size-4" />
                </button>
              </div>
              <h2 className="mt-4 text-2xl font-bold">Welcome to the Academy</h2>
              <p className="mt-1 text-sm text-white/85">
                Log in once. Switch between learners. See only the grade each child needs.
              </p>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-2 gap-2 rounded-lg bg-mta-cream p-1">
                <button
                  onClick={() => setMode("PARENT")}
                  className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    mode === "PARENT" ? "bg-white text-mta-blue-deep shadow-sm" : "text-muted-foreground"
                  }`}
                >
                  <GraduationCap className="size-4" /> Parent
                </button>
                <button
                  onClick={() => setMode("TEACHER")}
                  className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    mode === "TEACHER" ? "bg-white text-mta-red shadow-sm" : "text-muted-foreground"
                  }`}
                >
                  <BookOpen className="size-4" /> Teacher
                </button>
              </div>

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-xs font-semibold text-mta-blue-deep">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="password" className="text-xs font-semibold text-mta-blue-deep">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                  />
                </div>
                {mode === "PARENT" && (
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-mta-blue-deep">Your province</Label>
                    <Select value={province} onValueChange={setProvince}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {PROVINCES.map((p) => (
                          <SelectItem key={p} value={p}>{p}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-mta-blue hover:bg-mta-blue-deep text-white h-11"
                >
                  {loading ? (
                    <><Loader2 className="size-4 animate-spin" /> Signing in…</>
                  ) : (
                    <><LogIn className="size-4" /> Sign in as {mode === "PARENT" ? "Parent" : "Teacher"}</>
                  )}
                </Button>
              </form>

              <div className="mt-5 rounded-lg border border-dashed border-mta-blue/30 bg-mta-cream/50 p-3 text-xs">
                <div className="flex items-center gap-2 font-semibold text-mta-blue-deep">
                  <ShieldCheck className="size-3.5" /> Demo accounts — click to fill
                </div>
                <div className="mt-2 grid gap-1.5">
                  <button
                    type="button"
                    onClick={() => fillDemo("PARENT")}
                    className="flex items-center justify-between rounded-md bg-white px-2.5 py-1.5 text-left hover:bg-mta-blue/5"
                  >
                    <span className="font-medium text-foreground">Parent demo</span>
                    <span className="font-mono text-[0.7rem] text-muted-foreground">parent@midlands.co.za</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fillDemo("TEACHER")}
                    className="flex items-center justify-between rounded-md bg-white px-2.5 py-1.5 text-left hover:bg-mta-red/5"
                  >
                    <span className="font-medium text-foreground">Teacher demo (Mr. Ashiq)</span>
                    <span className="font-mono text-[0.7rem] text-muted-foreground">ashiq@midlands.co.za</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

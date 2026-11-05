"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  GraduationCap, Plus, X, UserRound, Trash2, ChevronRight,
  BookOpen, FileText, Award, Loader2, Filter, Sparkles, ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ResourceCard } from "./ResourceCard";
import { useApp } from "@/lib/store";
import { fetchResources } from "@/lib/data";
import type { SeedResource, TeacherFile } from "@/lib/data";
import { toast } from "sonner";

const GRADES = ["R", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];

const TYPE_FILTERS = [
  { value: "ALL", label: "All types" },
  { value: "WORKSHEET", label: "Worksheets" },
  { value: "NOTES", label: "Notes" },
  { value: "PAST_PAPER", label: "Past papers" },
  { value: "QUIZ", label: "Quizzes" },
  { value: "VIDEO", label: "Videos" },
];

export function ParentPortal() {
  const user = useApp((s) => s.user);
  const learners = useApp((s) => s.learners);
  const activeLearnerId = useApp((s) => s.activeLearnerId);
  const addLearner = useApp((s) => s.addLearner);
  const removeLearner = useApp((s) => s.removeLearner);
  const setActiveLearner = useApp((s) => s.setActiveLearner);
  const updateLearnerGrade = useApp((s) => s.updateLearnerGrade);

  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newGrade, setNewGrade] = useState("8");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [resources, setResources] = useState<SeedResource[]>([]);
  const [teacherFiles, setTeacherFiles] = useState<TeacherFile[]>([]);
  const [loading, setLoading] = useState(false);

  const activeLearner = learners.find((l) => l.id === activeLearnerId) ?? learners[0];

  const load = useCallback(async () => {
    if (!activeLearner) return;
    setLoading(true);
    try {
      const data = await fetchResources({ grade: activeLearner.grade, type: typeFilter });
      setResources(data.resources);
      setTeacherFiles(data.teacherFiles);
    } catch {
      toast.error("Couldn't load resources.");
    } finally {
      setLoading(false);
    }
  }, [activeLearner, typeFilter]);

  useEffect(() => {
    load();
  }, [load]);

  function handleAddLearner(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) {
      toast.error("Please enter a name.");
      return;
    }
    addLearner(newName.trim(), newGrade);
    toast.success(`${newName} added — switching to their grade ${newGrade} materials.`);
    setNewName("");
    setNewGrade("8");
    setAddOpen(false);
  }

  function handleRemove(id: string, name: string) {
    if (learners.length <= 1) {
      toast.error("At least one learner is required.");
      return;
    }
    removeLearner(id);
    toast.success(`Removed ${name} from your account.`);
  }

  if (!activeLearner) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <GraduationCap className="mx-auto size-12 text-mta-blue/50" />
        <h2 className="mt-4 text-2xl font-bold">Add your first learner</h2>
        <p className="mt-2 text-muted-foreground">You need at least one learner profile to see materials.</p>
        <Button onClick={() => setAddOpen(true)} className="mt-5 bg-mta-blue hover:bg-mta-blue-deep">
          <Plus className="size-4" /> Add learner
        </Button>
        <AddLearnerDialog
          open={addOpen}
          onOpenChange={setAddOpen}
          newName={newName}
          setNewName={setNewName}
          newGrade={newGrade}
          setNewGrade={setNewGrade}
          onSubmit={handleAddLearner}
        />
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-mta-red">
            <UserRound className="size-3.5" /> Parent portal
          </div>
          <h1 className="mt-2 text-3xl font-bold text-mta-blue-deep">
            Welcome back, {user?.name ?? "Parent"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            One account for the whole family. Pick a child to see only their grade's materials.
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)} className="bg-mta-blue hover:bg-mta-blue-deep">
          <Plus className="size-4" /> Add another learner
        </Button>
      </div>

      {/* Learner profile switcher */}
      <section className="mt-8">
        <h2 className="text-sm font-semibold text-mta-blue-deep uppercase tracking-wider">
          Your learners
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence>
            {learners.map((learner) => {
              const isActive = learner.id === activeLearner?.id;
              return (
                <motion.div
                  key={learner.id}
                  layout
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                >
                  <Card
                    className={`relative overflow-hidden p-4 cursor-pointer transition-all ${
                      isActive
                        ? "border-mta-red bg-mta-red/5 shadow-md ring-2 ring-mta-red/20"
                        : "border-mta-blue/15 hover:border-mta-blue/30 hover:shadow-sm"
                    }`}
                    onClick={() => setActiveLearner(learner.id)}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`grid size-12 place-items-center rounded-full font-bold ${
                          isActive ? "bg-mta-red text-white" : "bg-mta-blue/10 text-mta-blue-deep"
                        }`}
                      >
                        {learner.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold">{learner.name}</div>
                        <div className="text-xs text-muted-foreground">
                          Grade {learner.grade} {isActive && <span className="text-mta-red">· viewing now</span>}
                        </div>
                      </div>
                      {learners.length > 1 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemove(learner.id, learner.name);
                          }}
                          className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          aria-label={`Remove ${learner.name}`}
                        >
                          <Trash2 className="size-4" />
                        </button>
                      )}
                    </div>
                    {isActive && (
                      <div className="mt-3 flex items-center justify-between rounded-md bg-white/60 px-3 py-2 text-xs">
                        <span className="font-medium text-mta-red">Showing grade {learner.grade} materials</span>
                        <ChevronRight className="size-3.5 text-mta-red" />
                      </div>
                    )}
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>

          <button
            onClick={() => setAddOpen(true)}
            className="grid place-items-center rounded-xl border-2 border-dashed border-mta-blue/30 bg-white/40 p-4 text-sm text-mta-blue-deep/70 transition-colors hover:border-mta-blue/60 hover:bg-mta-blue/5 min-h-[110px]"
          >
            <div className="flex flex-col items-center gap-1">
              <Plus className="size-5" />
              <span className="font-medium">Add a learner</span>
              <span className="text-xs text-muted-foreground">for another child in a different grade</span>
            </div>
          </button>
        </div>
      </section>

      {/* Grade selector — quick switch */}
      <section className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-mta-blue-deep uppercase tracking-wider">
            Grade {activeLearner.grade} · materials
          </h2>
          <div className="flex items-center gap-2">
            <Filter className="size-4 text-muted-foreground" />
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-40 h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TYPE_FILTERS.map((t) => (
                  <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Quick grade picker for active learner — changes the learner's grade on click */}
        <div className="mt-4 flex flex-wrap gap-2">
          {GRADES.map((g) => {
            const isActive = g === activeLearner.grade;
            return (
              <button
                key={g}
                onClick={() => {
                  if (activeLearner && g !== activeLearner.grade) {
                    updateLearnerGrade(activeLearner.id, g);
                    toast.success(`${activeLearner.name} switched to Grade ${g}.`);
                  }
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                  isActive
                    ? "border-mta-red bg-mta-red text-white shadow-sm"
                    : "border-mta-blue/15 bg-white text-mta-blue-deep hover:border-mta-blue/40 hover:bg-mta-blue/5"
                }`}
                title={isActive ? `Currently Grade ${g}` : `Switch ${activeLearner.name} to Grade ${g}`}
              >
                G{g}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Tap a grade to switch <span className="font-medium text-foreground">{activeLearner.name}</span> —
          the materials below update automatically. To support multiple kids in different grades,
          use "Add another learner" above.
        </p>
      </section>

      {/* Materials list */}
      <section className="mt-6">
        {loading ? (
          <div className="grid place-items-center py-16 text-mta-blue/60">
            <Loader2 className="size-8 animate-spin" />
            <p className="mt-3 text-sm">Loading Grade {activeLearner.grade} materials…</p>
          </div>
        ) : resources.length + teacherFiles.length === 0 ? (
          <div className="rounded-xl border border-dashed border-mta-blue/30 bg-white/50 p-10 text-center">
            <BookOpen className="mx-auto size-10 text-mta-blue/40" />
            <p className="mt-3 text-sm font-medium">No materials match this filter for Grade {activeLearner.grade}.</p>
            <p className="text-xs text-muted-foreground">Try a different type filter.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {teacherFiles.map((file) => (
              <ResourceCard key={`t-${file.id}`} resource={file} isTeacherUpload />
            ))}
            {resources.map((r) => (
              <ResourceCard key={`r-${r.id}`} resource={r} />
            ))}
          </div>
        )}
      </section>

      <AddLearnerDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        newName={newName}
        setNewName={setNewName}
        newGrade={newGrade}
        setNewGrade={setNewGrade}
        onSubmit={handleAddLearner}
      />
    </main>
  );
}

interface AddDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  newName: string;
  setNewName: (v: string) => void;
  newGrade: string;
  setNewGrade: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

function AddLearnerDialog({ open, onOpenChange, newName, setNewName, newGrade, setNewGrade, onSubmit }: AddDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-mta-blue-deep">
            <Sparkles className="size-5 text-mta-red" /> Add a learner
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="l-name" className="text-xs font-semibold">Learner's name</Label>
            <Input
              id="l-name"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Aisha"
              autoFocus
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Their grade</Label>
            <Select value={newGrade} onValueChange={setNewGrade}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {GRADES.map((g) => (
                  <SelectItem key={g} value={g}>Grade {g}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" className="bg-mta-blue hover:bg-mta-blue-deep">
              Add learner <ArrowRight className="size-4" />
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

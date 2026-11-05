"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  UploadCloud, FileText, Loader2, CheckCircle2, X, BookOpen,
  Trash2, ArrowRight, Image as ImageIcon, File, Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ResourceCard } from "./ResourceCard";
import { useApp } from "@/lib/store";
import { fetchResources, uploadTeacherFile } from "@/lib/data";
import type { SeedResource, TeacherFile } from "@/lib/data";
import { toast } from "sonner";

const GRADES = ["R", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];

const MAX_FILE_KB = 1500; // ~1.5 MB — keeps base64 demo storage light

export function TeacherPortal() {
  const user = useApp((s) => s.user);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [grade, setGrade] = useState("8");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const [resources, setResources] = useState<SeedResource[]>([]);
  const [teacherFiles, setTeacherFiles] = useState<TeacherFile[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchResources({ grade: "ALL" });
      setResources(data.resources);
      setTeacherFiles(data.teacherFiles);
    } catch {
      toast.error("Couldn't load resources.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function handlePickFile() {
    fileInputRef.current?.click();
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_FILE_KB * 1024) {
      toast.error(`File is too large for the demo (max ${MAX_FILE_KB} KB).`);
      return;
    }
    setSelectedFile(file);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  }

  function clearFile() {
    setSelectedFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function readFileAsDataURL(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error("Could not read file"));
      reader.readAsDataURL(file);
    });
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile) {
      toast.error("Please pick a file from your device.");
      return;
    }
    if (!title.trim()) {
      toast.error("Please give the resource a title.");
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await readFileAsDataURL(selectedFile);
      await uploadTeacherFile({
        title: title.trim(),
        description: description.trim(),
        grade,
        uploadedBy: user?.name ?? "Mr. Ashiq",
        fileName: selectedFile.name,
        fileType: selectedFile.type,
        fileSizeKb: Math.round(selectedFile.size / 1024),
        dataUrl,
      });
      toast.success("Uploaded — your file is now visible on the academy site.");
      setTitle("");
      setDescription("");
      setSelectedFile(null);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  const isImage = selectedFile?.type.startsWith("image/");
  const fileSizeKb = selectedFile ? Math.round(selectedFile.size / 1024) : 0;

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-mta-red">
            <BookOpen className="size-3.5" /> Teacher portal
          </div>
          <h1 className="mt-2 text-3xl font-bold text-mta-blue-deep">
            Mr. Ashiq's dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Load personal resources straight from your device — they appear on the academy site immediately.
          </p>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Upload form */}
        <Card className="lg:col-span-5 p-6 border-mta-blue/15">
          <h2 className="text-lg font-semibold text-mta-blue-deep flex items-center gap-2">
            <UploadCloud className="size-5 text-mta-red" /> Upload from your device
          </h2>
          <form onSubmit={handleUpload} className="mt-5 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="t-title" className="text-xs font-semibold">Resource title</Label>
              <Input
                id="t-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Trigonometry Identities — one-pager"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t-desc" className="text-xs font-semibold">Description (optional)</Label>
              <Textarea
                id="t-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What's inside? When should learners use it?"
                rows={2}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Target grade</Label>
              <Select value={grade} onValueChange={setGrade}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {GRADES.map((g) => (
                    <SelectItem key={g} value={g}>Grade {g}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">File from your device</Label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,application/pdf,text/plain"
                onChange={handleFileChange}
                className="hidden"
              />
              {!selectedFile ? (
                <button
                  type="button"
                  onClick={handlePickFile}
                  className="grid w-full place-items-center gap-2 rounded-xl border-2 border-dashed border-mta-blue/30 bg-mta-cream/40 p-8 text-center transition-colors hover:border-mta-blue/60 hover:bg-mta-blue/5"
                >
                  <UploadCloud className="size-8 text-mta-blue" />
                  <span className="text-sm font-medium text-mta-blue-deep">Tap to pick a file</span>
                  <span className="text-xs text-muted-foreground">Images, PDFs or text — max {MAX_FILE_KB} KB for the demo</span>
                </button>
              ) : (
                <div className="rounded-xl border border-mta-blue/20 bg-white p-4">
                  <div className="flex items-center gap-3">
                    <div className="grid size-12 place-items-center rounded-lg bg-mta-blue/10">
                      {isImage && previewUrl ? (
                        <img src={previewUrl} alt="" className="size-12 rounded-lg object-cover" />
                      ) : (
                        <File className="size-6 text-mta-blue" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{selectedFile.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {selectedFile.type || "unknown"} · {fileSizeKb} KB
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={clearFile}
                      className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      aria-label="Remove file"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <Button
              type="submit"
              disabled={uploading || !selectedFile}
              className="w-full bg-mta-blue hover:bg-mta-blue-deep text-white h-11"
            >
              {uploading ? (
                <><Loader2 className="size-4 animate-spin" /> Uploading…</>
              ) : (
                <><UploadCloud className="size-4" /> Publish to academy site</>
              )}
            </Button>
          </form>

          <div className="mt-5 flex items-start gap-2 rounded-lg bg-mta-cream/50 border border-mta-blue/15 p-3 text-xs text-muted-foreground">
            <Sparkles className="size-4 text-mta-red shrink-0 mt-0.5" />
            <p>
              Files you upload are immediately visible to every parent whose
              learner is in the matching grade — try uploading a Grade 8 file
              and then log in as the parent demo to see it appear.
            </p>
          </div>
        </Card>

        {/* Your uploads + library */}
        <div className="lg:col-span-7 space-y-8">
          <section>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-mta-blue-deep flex items-center gap-2">
                <ImageIcon className="size-5 text-mta-red" /> Your uploads
              </h2>
              <span className="text-xs text-muted-foreground">
                {teacherFiles.filter((f) => f.uploadedBy === (user?.name ?? "Mr. Ashiq")).length} file(s)
              </span>
            </div>
            <div className="mt-4">
              {loading ? (
                <div className="grid place-items-center py-10 text-mta-blue/60">
                  <Loader2 className="size-7 animate-spin" />
                </div>
              ) : teacherFiles.length === 0 ? (
                <div className="rounded-xl border border-dashed border-mta-blue/30 bg-white/50 p-8 text-center">
                  <UploadCloud className="mx-auto size-8 text-mta-blue/40" />
                  <p className="mt-2 text-sm">No teacher uploads yet — try uploading from the form on the left.</p>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  <AnimatePresence>
                    {teacherFiles
                      .filter((f) => f.uploadedBy === (user?.name ?? "Mr. Ashiq"))
                      .map((file) => (
                        <ResourceCard key={file.id} resource={file} isTeacherUpload />
                      ))}
                    {teacherFiles
                      .filter((f) => f.uploadedBy !== (user?.name ?? "Mr. Ashiq"))
                      .map((file) => (
                        <ResourceCard key={file.id} resource={file} isTeacherUpload />
                      ))}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-mta-blue-deep flex items-center gap-2">
              <FileText className="size-5 text-mta-red" /> Academy library ({resources.length})
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              The full curriculum library seeded by Mr. Ashiq — sorted newest first.
            </p>
            <div className="mt-4">
              {loading ? (
                <div className="grid place-items-center py-10 text-mta-blue/60">
                  <Loader2 className="size-7 animate-spin" />
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 max-h-[28rem] overflow-y-auto mta-scroll pr-1">
                  {resources.slice(0, 24).map((r) => (
                    <ResourceCard key={r.id} resource={r} />
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

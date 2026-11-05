"use client";

import { motion } from "framer-motion";
import { FileText, BookOpen, FileQuestion, Video, Award, Upload, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SeedResource, TeacherFile } from "@/lib/data";

const TYPE_META: Record<string, { icon: typeof FileText; label: string; color: string; bg: string }> = {
  WORKSHEET: { icon: FileText, label: "Worksheet", color: "text-mta-blue", bg: "bg-mta-blue/10" },
  NOTES: { icon: BookOpen, label: "Notes", color: "text-mta-red", bg: "bg-mta-red/10" },
  PAST_PAPER: { icon: Award, label: "Past Paper", color: "text-mta-gold", bg: "bg-mta-gold/15" },
  QUIZ: { icon: FileQuestion, label: "Quiz", color: "text-mta-blue-deep", bg: "bg-mta-blue/15" },
  VIDEO: { icon: Video, label: "Video", color: "text-mta-red-deep", bg: "bg-mta-red/15" },
};

type ResourceLike = SeedResource | TeacherFile;

export function ResourceCard({ resource, isTeacherUpload = false }: { resource: ResourceLike; isTeacherUpload?: boolean }) {
  const typeKey = (resource as SeedResource).type;
  const typeMeta = TYPE_META[typeKey] ?? {
    icon: isTeacherUpload ? Upload : FileText,
    label: "Teacher Upload",
    color: "text-mta-blue",
    bg: "bg-mta-blue/10",
  };
  const Icon = typeMeta.icon;
  const isTFile = isTeacherUpload || "fileName" in resource;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="group flex flex-col overflow-hidden rounded-xl border border-mta-blue/15 bg-white p-4 transition-shadow hover:shadow-lg hover:shadow-mta-blue/10"
    >
      <div className="flex items-start gap-3">
        <div className={`grid size-11 shrink-0 place-items-center rounded-lg ${typeMeta.bg}`}>
          <Icon className={`size-5 ${typeMeta.color}`} strokeWidth={1.7} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`rounded-full px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-wider ${typeMeta.bg} ${typeMeta.color}`}>
              {typeMeta.label}
            </span>
            <span className="rounded-full bg-mta-cream px-2 py-0.5 text-[0.6rem] font-semibold text-mta-blue-deep">
              G{resource.grade}
            </span>
            {isTeacherUpload && (
              <span className="rounded-full bg-mta-red/10 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wider text-mta-red">
                Teacher file
              </span>
            )}
          </div>
          <h3 className="mt-2 line-clamp-2 text-sm font-semibold leading-snug text-foreground">
            {resource.title}
          </h3>
        </div>
      </div>

      {"description" in resource && resource.description ? (
        <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
          {resource.description}
        </p>
      ) : null}

      <div className="mt-3 flex items-center justify-between text-[0.7rem] text-muted-foreground">
        <span className="truncate">
          {"uploadedBy" in resource && resource.uploadedBy ? `By ${resource.uploadedBy}` : ""}
        </span>
        {"fileSizeKb" in resource && resource.fileSizeKb ? (
          <span>{Math.round(resource.fileSizeKb as number)} KB</span>
        ) : null}
      </div>

      <div className="mt-3 flex items-center gap-2">
        {isTFile && "dataUrl" in resource ? (
          <Button
            asChild
            size="sm"
            className="bg-mta-blue hover:bg-mta-blue-deep"
          >
            <a href={(resource as TeacherFile).dataUrl} download={(resource as TeacherFile).fileName}>
              <Download className="size-3.5" /> Download
            </a>
          </Button>
        ) : (
          <Button size="sm" variant="outline" className="border-mta-blue/30 text-mta-blue-deep hover:bg-mta-blue/5">
            <BookOpen className="size-3.5" /> Open
          </Button>
        )}
        {"topic" in resource && resource.topic ? (
          <span className="ml-auto text-[0.7rem] text-muted-foreground truncate">
            {(resource as SeedResource).topic}
          </span>
        ) : null}
      </div>
    </motion.div>
  );
}

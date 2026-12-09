"use client";

import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import type { Job } from "@/lib/api";

const STAGE_LABELS: Record<string, string> = {
  ingest: "Import",
  detect: "Détection",
  track: "Suivi",
  teams: "Équipes",
  identify: "Identification",
  pitch: "Terrain",
  events: "Actions",
  stats: "Statistiques",
  clips: "Clips",
  reel: "Reel",
};

const STATUS: Record<
  Job["status"],
  { label: string; variant: "neutral" | "accent" | "positive" | "destructive" }
> = {
  queued: { label: "En attente", variant: "neutral" },
  running: { label: "En cours", variant: "accent" },
  done: { label: "Terminé", variant: "positive" },
  failed: { label: "Échec", variant: "destructive" },
};

export function JobProgress({ job }: { job: Job }) {
  const s = STATUS[job.status];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          <span className="text-callout font-medium">
            {job.stage ? (STAGE_LABELS[job.stage] ?? job.stage) : "Préparation"}
          </span>
          <span className="truncate text-caption text-muted-foreground">{job.message ?? " "}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-callout text-muted-foreground tabular">
            {Math.round(job.progress * 100)} %
          </span>
          <Badge variant={s.variant}>{s.label}</Badge>
        </div>
      </div>
      <Progress value={job.progress} label="Progression du traitement" />
    </div>
  );
}

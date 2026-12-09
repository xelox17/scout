"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { API_BASE, api, type AppSettings, type HardwareInfo, type Health, type Job } from "@/lib/api";

export function useHealth() {
  return useQuery({
    queryKey: ["health"],
    queryFn: () => api<Health>("/health"),
    refetchInterval: 10_000,
    retry: false,
  });
}

export function useHardware() {
  return useQuery({
    queryKey: ["hardware"],
    queryFn: () => api<HardwareInfo>("/system/hardware"),
    staleTime: 60_000,
  });
}

export function useAppSettings() {
  return useQuery({ queryKey: ["settings"], queryFn: () => api<AppSettings>("/settings") });
}

export function useJobs() {
  return useQuery({ queryKey: ["jobs"], queryFn: () => api<Job[]>("/jobs?limit=5") });
}

export function useStartDemoJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api<Job>("/jobs/demo", { method: "POST", body: JSON.stringify({ steps: 24, delay_s: 0.25 }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["jobs"] }),
  });
}

/** Suit une tâche en temps réel par Server-Sent Events. */
export function useJobStream(jobId: number | null) {
  const qc = useQueryClient();
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (jobId == null) return;
    const source = new EventSource(`${API_BASE}/jobs/${jobId}/events`);
    source.addEventListener("progress", (e) => {
      const next = JSON.parse((e as MessageEvent).data) as Job;
      setJob(next);
      setError(null);
      if (next.status === "done" || next.status === "failed") {
        source.close();
        qc.invalidateQueries({ queryKey: ["jobs"] });
      }
    });
    source.onerror = () => {
      // Le navigateur se reconnecte seul ; on ne signale qu'une coupure durable.
      if (source.readyState === EventSource.CLOSED) setError("Connexion au flux perdue.");
    };
    return () => source.close();
  }, [jobId, qc]);

  return { job: jobId == null ? null : job, error };
}

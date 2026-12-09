/**
 * Client de l'API FastAPI. Le front appelle `/api/*`, que Next.js relaie vers
 * l'API locale (voir next.config.ts) : un seul port à ouvrir, y compris depuis l'iPhone.
 */

export const API_BASE = "/api";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch {
    throw new ApiError(0, "Impossible de joindre l'API. Est-elle lancée (just dev) ?");
  }
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail);
    } catch {}
    if (res.status >= 500 && res.status < 600 && !detail) detail = "Erreur du serveur";
    throw new ApiError(res.status, detail);
  }
  return res.json() as Promise<T>;
}

// ---- Types partagés (miroir des modèles Pydantic) ----

export type Device = "cuda" | "mps" | "cpu";

export interface ProcessingProfile {
  detector_variant: string;
  analysis_fps: number;
  batch_size: number;
  ball_slicing: boolean;
  est_minutes_per_match_minute: number;
}

export interface HardwareInfo {
  device: Device;
  device_name: string;
  gpu_memory_gb: number | null;
  torch_installed: boolean;
  torch_version: string | null;
  ffmpeg_available: boolean;
  cpu_count: number;
  platform: string;
  requested: string;
  profile: ProcessingProfile;
  recommend_cloud: boolean;
}

export interface AppSettings {
  data_dir: string;
  device: string;
  event_thresholds: Record<string, Record<string, number>>;
}

export type JobStatus = "queued" | "running" | "done" | "failed";

export interface Job {
  id: number;
  kind: string;
  match_id: number | null;
  status: JobStatus;
  stage: string | null;
  progress: number;
  message: string | null;
  created_at: string;
  updated_at: string;
}

export interface Health {
  status: "ok";
  version: string;
}

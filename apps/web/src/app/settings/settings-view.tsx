"use client";

import { CloudCog } from "lucide-react";

import { PageHeader, Stagger, StaggerItem } from "@/components/layout/page-header";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { InfoRow, Separator, Spinner } from "@/components/ui/misc";
import { useAppSettings, useHardware } from "@/hooks/use-api";

const DEVICE_LABEL = {
  cuda: "GPU NVIDIA (CUDA)",
  mps: "Apple Silicon (MPS)",
  cpu: "Processeur (CPU)",
} as const;

const SECTION_LABELS: Record<string, string> = {
  possession: "Possession",
  pass: "Passe",
  dribble: "Dribble",
  shot: "Tir",
  acceleration: "Accélération",
  sanity: "Garde-fous",
};

const KEY_LABELS: Record<string, [string, string]> = {
  max_distance_m: ["Distance max au ballon", "m"],
  min_duration_s: ["Durée minimale", "s"],
  min_ball_travel_m: ["Trajet minimal du ballon", "m"],
  opponent_radius_m: ["Rayon de l’adversaire", "m"],
  min_ball_speed_kmh: ["Vitesse minimale du ballon", "km/h"],
  max_angle_to_goal_deg: ["Angle max vers le but", "°"],
  min_speed_kmh: ["Vitesse minimale", "km/h"],
  max_player_speed_kmh: ["Vitesse max plausible", "km/h"],
};

function formatEstimate(minutesPerMatchMinute: number) {
  const total = Math.round(minutesPerMatchMinute * 90);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? `~${h} h ${m.toString().padStart(2, "0")}` : `~${m} min`;
}

export function SettingsView() {
  const hw = useHardware();
  const settings = useAppSettings();

  return (
    <>
      <PageHeader title="Réglages" description="Matériel détecté, seuils des actions et stockage." />
      <Stagger className="flex flex-col gap-5">
        <StaggerItem>
          <Card>
            <CardHeader>
              <CardTitle>Appareil de calcul</CardTitle>
              <CardDescription>
                Détection automatique : GPU NVIDIA, sinon Apple Silicon, sinon processeur.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {hw.isPending ? (
                <Spinner />
              ) : hw.isError ? (
                <p className="text-callout text-destructive">{hw.error.message}</p>
              ) : (
                <>
                  <div className="divide-y">
                    <InfoRow label="Appareil">
                      <span className="flex items-center justify-end gap-2">
                        {DEVICE_LABEL[hw.data.device]}
                        <Badge variant={hw.data.device === "cpu" ? "neutral" : "accent"}>
                          {hw.data.device.toUpperCase()}
                        </Badge>
                      </span>
                    </InfoRow>
                    <InfoRow label="Nom">{hw.data.device_name}</InfoRow>
                    {hw.data.gpu_memory_gb && (
                      <InfoRow label="Mémoire GPU">{hw.data.gpu_memory_gb} Go</InfoRow>
                    )}
                    <InfoRow label="Cœurs processeur">{hw.data.cpu_count}</InfoRow>
                    <InfoRow label="PyTorch">
                      {hw.data.torch_installed ? hw.data.torch_version : "Pas encore installé (étape 1)"}
                    </InfoRow>
                    <InfoRow label="FFmpeg">
                      {hw.data.ffmpeg_available ? (
                        <Badge variant="positive" dot>
                          Disponible
                        </Badge>
                      ) : (
                        <Badge variant="warning" dot>
                          Introuvable
                        </Badge>
                      )}
                    </InfoRow>
                    <InfoRow label="Modèle de détection">{hw.data.profile.detector_variant}</InfoRow>
                    <InfoRow label="Images analysées">{hw.data.profile.analysis_fps} par seconde</InfoRow>
                    <InfoRow label="Match de 90 min (estimation)">
                      {formatEstimate(hw.data.profile.est_minutes_per_match_minute)}
                    </InfoRow>
                  </div>
                  {hw.data.recommend_cloud && (
                    <div className="mt-5 flex gap-3 rounded-lg bg-muted p-4">
                      <CloudCog
                        className="mt-0.5 size-5 shrink-0 text-primary"
                        strokeWidth={1.75}
                        aria-hidden
                      />
                      <p className="text-callout text-muted-foreground">
                        <span className="font-medium text-foreground">Pas de carte graphique détectée.</span>{" "}
                        Ça suffit pour tester sur 10 minutes. Pour un match complet, le notebook Colab ou
                        Kaggle (gratuit) fera le calcul lourd, morceau par morceau.
                      </p>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card>
            <CardHeader>
              <CardTitle>Seuils des actions</CardTitle>
              <CardDescription>
                Lus depuis <code className="font-mono text-caption">config/events.toml</code>. Modifiables ici
                à l’étape 3.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {settings.data ? (
                <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
                  {Object.entries(settings.data.event_thresholds).map(([section, values]) => (
                    <div key={section}>
                      <p className="text-eyebrow text-muted-foreground">
                        {SECTION_LABELS[section] ?? section}
                      </p>
                      <div className="mt-1 divide-y">
                        {Object.entries(values).map(([k, v]) => (
                          <InfoRow key={k} label={KEY_LABELS[k]?.[0] ?? k}>
                            <span className="tabular">
                              {v.toLocaleString("fr-FR")}
                              {KEY_LABELS[k] && (
                                <span className="font-normal text-muted-foreground"> {KEY_LABELS[k][1]}</span>
                              )}
                            </span>
                          </InfoRow>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <Spinner />
              )}
            </CardContent>
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card>
            <CardHeader>
              <CardTitle>Stockage et apparence</CardTitle>
            </CardHeader>
            <CardContent>
              <InfoRow label="Dossier des données">
                <code className="font-mono text-caption break-all">{settings.data?.data_dir ?? "…"}</code>
              </InfoRow>
              <Separator />
              <div className="flex items-center justify-between gap-4 py-3">
                <span className="text-callout text-muted-foreground">Apparence</span>
                <ThemeToggle withLabels />
              </div>
            </CardContent>
          </Card>
        </StaggerItem>
      </Stagger>
    </>
  );
}

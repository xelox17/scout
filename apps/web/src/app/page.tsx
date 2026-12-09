"use client";

import { Clapperboard, Cpu, Film, UserRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { JobProgress } from "@/components/job-progress";
import { PageHeader, Stagger, StaggerItem } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Spinner, StatusDot } from "@/components/ui/misc";
import { useHardware, useHealth, useJobStream, useStartDemoJob } from "@/hooks/use-api";

const DEVICE_LABEL = { cuda: "GPU NVIDIA", mps: "Apple Silicon", cpu: "Processeur" } as const;

export default function HomePage() {
  const health = useHealth();
  const hardware = useHardware();
  const startDemo = useStartDemoJob();
  const [jobId, setJobId] = useState<number | null>(null);
  const { job } = useJobStream(jobId);

  const online = health.isSuccess;

  return (
    <>
      <PageHeader
        eyebrow="Scout"
        title="Chaque action, au bon moment."
        description="Téléverse un match, indique le numéro du joueur. Scout le retrouve, le suit et prépare ses clips."
        actions={
          <Button size="lg" disabled title="Disponible à l'étape 1">
            Téléverser un match
          </Button>
        }
      />

      <Stagger className="grid gap-5 md:grid-cols-3">
        <StaggerItem>
          <Card className="h-full">
            <CardHeader>
              <CardDescription>Système</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex items-center gap-2.5">
                {health.isPending ? <Spinner /> : <StatusDot tone={online ? "positive" : "destructive"} />}
                <span className="text-callout font-medium">
                  {health.isPending ? "Connexion…" : online ? "API connectée" : "API injoignable"}
                </span>
              </div>
              <div className="flex items-center gap-2.5 text-callout">
                <Cpu className="size-4 text-muted-foreground" strokeWidth={1.75} aria-hidden />
                {hardware.data ? (
                  <span>
                    {DEVICE_LABEL[hardware.data.device]}
                    <span className="text-muted-foreground">
                      {" "}
                      · {hardware.data.profile.analysis_fps} images/s
                    </span>
                  </span>
                ) : (
                  <span className="text-muted-foreground">Matériel inconnu</span>
                )}
              </div>
              {health.isError && (
                <p className="text-caption text-muted-foreground">
                  Lance <code className="font-mono">just dev</code> à la racine du projet.
                </p>
              )}
              <Link href="/settings" className="text-callout text-primary hover:underline">
                Voir les réglages
              </Link>
            </CardContent>
          </Card>
        </StaggerItem>

        <StaggerItem className="md:col-span-2">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Traitements en cours</CardTitle>
              <CardDescription>La progression s’affiche ici en temps réel.</CardDescription>
            </CardHeader>
            <CardContent>
              {job ? (
                <div className="flex flex-col gap-5">
                  <JobProgress job={job} />
                  {(job.status === "done" || job.status === "failed") && (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="self-start"
                      onClick={() => setJobId(null)}
                    >
                      Fermer
                    </Button>
                  )}
                </div>
              ) : (
                <EmptyState
                  icon={Clapperboard}
                  title="Aucun traitement"
                  description="Lance un test pour vérifier que le worker et le suivi en direct fonctionnent."
                  action={
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={!online || startDemo.isPending}
                      onClick={() => startDemo.mutate(undefined, { onSuccess: (j) => setJobId(j.id) })}
                    >
                      {startDemo.isPending ? <Spinner className="text-current" /> : null}
                      Tester le worker
                    </Button>
                  }
                />
              )}
              {startDemo.isError && (
                <p className="mt-3 text-center text-caption text-destructive">{startDemo.error.message}</p>
              )}
            </CardContent>
          </Card>
        </StaggerItem>

        <StaggerItem className="md:col-span-2">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Derniers matchs</CardTitle>
            </CardHeader>
            <CardContent>
              <EmptyState
                icon={Film}
                title="Aucun match pour l’instant"
                description="Le téléversement arrive à l’étape 1 : vidéo, numéro, couleurs, adversaire."
              />
            </CardContent>
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Joueurs suivis</CardTitle>
            </CardHeader>
            <CardContent>
              <EmptyState
                icon={UserRound}
                title="Aucun joueur"
                description="Il sera créé avec le premier match."
              />
            </CardContent>
          </Card>
        </StaggerItem>
      </Stagger>
    </>
  );
}

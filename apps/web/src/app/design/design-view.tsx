"use client";

import { ArrowRight, Film, Play, Plus } from "lucide-react";
import { useEffect, useState } from "react";

import { JobProgress } from "@/components/job-progress";
import { PageHeader } from "@/components/layout/page-header";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input } from "@/components/ui/input";
import { InfoRow, Kbd, Spinner, StatusDot } from "@/components/ui/misc";
import { Progress } from "@/components/ui/progress";
import { Segmented } from "@/components/ui/segmented";
import { Stat } from "@/components/ui/stat";
import type { Job } from "@/lib/api";
import { cn } from "@/lib/utils";

const COLORS = [
  { name: "background", note: "Fond de page" },
  { name: "card", note: "Cartes" },
  { name: "foreground", note: "Texte principal" },
  { name: "muted-foreground", note: "Texte secondaire" },
  { name: "subtle", note: "Texte tertiaire" },
  { name: "border", note: "Séparateurs 1 px" },
  { name: "secondary", note: "Remplissage" },
  { name: "primary", note: "Accent unique" },
  { name: "positive", note: "Validé" },
  { name: "warning", note: "Attention" },
  { name: "destructive", note: "Erreur, rejet" },
];

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-5 border-t pt-10">
      <div className="flex flex-col gap-1">
        <h2 className="text-title-2">{title}</h2>
        {description && <p className="text-callout text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function Swatches() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {COLORS.map((c) => (
        <div key={c.name} className="flex items-center gap-3 rounded-lg bg-card p-3 shadow-card">
          <span
            className="size-10 shrink-0 rounded-md border"
            style={{ background: `var(--${c.name})` }}
            aria-hidden
          />
          <div className="min-w-0">
            <p className="truncate font-mono text-caption">{c.name}</p>
            <p className="text-caption text-muted-foreground">{c.note}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Le même mini-écran, en clair et en sombre côte à côte. */
function ThemePreview({ mode }: { mode: "light" | "dark" }) {
  return (
    <div className={cn(mode, "rounded-2xl bg-background p-5 text-foreground ring-1 ring-border")}>
      <p className="mb-3 text-eyebrow text-muted-foreground">{mode === "light" ? "Clair" : "Sombre"}</p>
      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <span className="text-title-3">Malek · n° 10</span>
            <Badge variant="accent">12 actions</Badge>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Stat value="9,4" unit="km" label="Distance" />
            <Stat value="31,2" unit="km/h" label="Vitesse max" />
            <Stat value="14" label="Sprints" />
          </div>
          <Progress value={0.64} label="Exemple" />
          <div className="flex gap-2">
            <Button size="sm">Valider</Button>
            <Button size="sm" variant="secondary">
              Rejeter
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function DesignView() {
  const [view, setView] = useState<"wide" | "iso">("wide");
  const [range, setRange] = useState<"match" | "season" | "last5">("match");
  const [fake, setFake] = useState<Job>({
    id: 0,
    kind: "demo",
    match_id: null,
    status: "running",
    stage: "detect",
    progress: 0.2,
    message: "Morceau 2/6",
    created_at: "",
    updated_at: "",
  });

  // Progression simulée en boucle pour voir l'animation.
  useEffect(() => {
    const t = setInterval(() => {
      setFake((j) => {
        const p = j.progress >= 1 ? 0 : Math.min(1, j.progress + 0.08);
        const stages = ["ingest", "detect", "track", "teams"];
        return {
          ...j,
          progress: p,
          stage: stages[Math.min(3, Math.floor(p * 4))],
          status: p >= 1 ? "done" : "running",
          message: p >= 1 ? "Terminé" : `Morceau ${Math.ceil(p * 6) || 1}/6`,
        };
      });
    }, 900);
    return () => clearInterval(t);
  }, []);

  return (
    <>
      <PageHeader
        eyebrow="Système de design"
        title="Composants Scout"
        description="Tous les éléments de l’interface, au même endroit. Les tokens vivent dans src/app/globals.css."
        actions={<ThemeToggle withLabels />}
      />

      <div className="flex flex-col gap-14">
        <Section title="Clair et sombre" description="Le même écran dans les deux apparences.">
          <div className="grid gap-5 md:grid-cols-2">
            <ThemePreview mode="light" />
            <ThemePreview mode="dark" />
          </div>
        </Section>

        <Section
          title="Couleurs"
          description="Neutres Apple, un seul accent bleu, trois couleurs d’état réservées aux statuts."
        >
          <Swatches />
        </Section>

        <Section title="Typographie" description="Police système Apple (SF Pro), Inter en secours.">
          <Card>
            <CardContent className="flex flex-col gap-5">
              <p className="text-hero">Hero 64</p>
              <p className="text-title-1">Titre 1 · Stats du match</p>
              <p className="text-title-2">Titre 2 · Actions à valider</p>
              <p className="text-title-3">Titre 3 · Carte de chaleur</p>
              <p className="max-w-prose text-body">
                Corps 17 px. La plateforme retrouve le joueur, le suit tout le match et repère chacune de ses
                actions à la seconde près.
              </p>
              <p className="text-callout text-muted-foreground">Callout 15 px, texte secondaire.</p>
              <p className="text-caption text-subtle">Légende 13 px, texte tertiaire.</p>
              <p className="text-eyebrow text-muted-foreground">Surtitre</p>
              <p className="text-title-2 tabular">12:34 · 31,2 km/h</p>
            </CardContent>
          </Card>
        </Section>

        <Section title="Boutons">
          <Card>
            <CardContent className="flex flex-col gap-6">
              <div className="flex flex-wrap items-center gap-3">
                <Button>Principal</Button>
                <Button variant="secondary">Secondaire</Button>
                <Button variant="ghost">Discret</Button>
                <Button variant="link">
                  Lien <ArrowRight />
                </Button>
                <Button variant="destructive">Rejeter</Button>
                <Button disabled>Désactivé</Button>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button size="lg">
                  <Plus /> Téléverser un match
                </Button>
                <Button size="md">Moyen</Button>
                <Button size="sm">Petit</Button>
                <Button size="icon" variant="secondary" aria-label="Lecture">
                  <Play />
                </Button>
                <Button size="sm" variant="secondary">
                  <Spinner className="text-current" /> En cours
                </Button>
              </div>
            </CardContent>
          </Card>
        </Section>

        <Section title="Badges et états">
          <Card>
            <CardContent className="flex flex-wrap items-center gap-3">
              <Badge>À valider</Badge>
              <Badge variant="accent">Tir</Badge>
              <Badge variant="positive" dot>
                Validé
              </Badge>
              <Badge variant="warning" dot>
                Confiance faible
              </Badge>
              <Badge variant="destructive" dot>
                Rejeté
              </Badge>
              <Badge variant="outline">16:9</Badge>
              <span className="ml-2 flex items-center gap-2 text-callout">
                <StatusDot tone="positive" /> En ligne
              </span>
              <span className="flex items-center gap-2 text-callout">
                <StatusDot tone="neutral" /> Hors ligne
              </span>
            </CardContent>
          </Card>
        </Section>

        <Section title="Champs">
          <Card>
            <CardContent className="grid gap-5 sm:grid-cols-2">
              <Field label="Nom du joueur" htmlFor="d-name">
                <Input id="d-name" placeholder="Malek" />
              </Field>
              <Field label="Numéro" htmlFor="d-num" hint="Celui du maillot ce jour-là.">
                <Input id="d-num" inputMode="numeric" placeholder="10" />
              </Field>
              <Field label="Adversaire" htmlFor="d-opp" error="Indique l’adversaire.">
                <Input id="d-opp" aria-invalid />
              </Field>
              <Field label="Désactivé" htmlFor="d-dis">
                <Input id="d-dis" disabled value="AS Monastir" readOnly />
              </Field>
            </CardContent>
          </Card>
        </Section>

        <Section title="Contrôles segmentés">
          <Card>
            <CardContent className="flex flex-wrap items-center gap-4">
              <Segmented
                ariaLabel="Vue"
                value={view}
                onChange={setView}
                options={[
                  { value: "wide", label: "Vue large" },
                  { value: "iso", label: "Caméra isolée" },
                ]}
              />
              <Segmented
                ariaLabel="Période"
                value={range}
                onChange={setRange}
                options={[
                  { value: "match", label: "Ce match" },
                  { value: "last5", label: "5 derniers" },
                  { value: "season", label: "Saison" },
                ]}
              />
            </CardContent>
          </Card>
        </Section>

        <Section
          title="Progression"
          description="Barre animée par ressort, alimentée en direct par le worker (SSE)."
        >
          <Card>
            <CardContent className="flex flex-col gap-6">
              <JobProgress job={fake} />
              <Progress value={0.33} label="Exemple statique" />
            </CardContent>
          </Card>
        </Section>

        <Section title="Chiffres clés">
          <Card>
            <CardContent className="grid grid-cols-2 gap-6 sm:grid-cols-4">
              <Stat value="9,4" unit="km" label="Distance parcourue" />
              <Stat value="31,2" unit="km/h" label="Vitesse max" />
              <Stat value="14" label="Sprints" />
              <Stat value="57" label="Touches de balle" />
            </CardContent>
          </Card>
        </Section>

        <Section title="Cartes">
          <div className="grid gap-5 md:grid-cols-3">
            <Card interactive>
              <CardHeader>
                <CardDescription>Interactive</CardDescription>
                <CardTitle>Monastir – Sfaxien</CardTitle>
              </CardHeader>
              <CardContent className="text-callout text-muted-foreground">Survole-moi.</CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Informations</CardTitle>
              </CardHeader>
              <CardContent className="divide-y py-2 sm:py-3">
                <InfoRow label="Durée">94:12</InfoRow>
                <InfoRow label="Résolution">1920 × 1080</InfoRow>
                <InfoRow label="Images/s">25</InfoRow>
              </CardContent>
            </Card>
            <Card>
              <EmptyState
                icon={Film}
                title="Aucun clip"
                description="Valide des actions pour générer leurs clips."
                action={
                  <Button size="sm" variant="secondary">
                    Voir les actions
                  </Button>
                }
              />
            </Card>
          </div>
        </Section>

        <Section title="Raccourcis clavier" description="Écran de validation des actions.">
          <Card>
            <CardContent className="grid gap-4 text-callout sm:grid-cols-2">
              <span className="flex items-center gap-3">
                <Kbd>V</Kbd> Valider l’action
              </span>
              <span className="flex items-center gap-3">
                <Kbd>R</Kbd> Rejeter l’action
              </span>
              <span className="flex items-center gap-3">
                <Kbd>←</Kbd>
                <Kbd>→</Kbd> Action précédente / suivante
              </span>
              <span className="flex items-center gap-3">
                <Kbd>Espace</Kbd> Lecture / pause
              </span>
            </CardContent>
          </Card>
        </Section>
      </div>
    </>
  );
}

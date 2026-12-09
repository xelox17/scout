import { cn } from "@/lib/utils";

/** Touche clavier (raccourcis de l'écran de validation). */
export function Kbd({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <kbd
      className={cn(
        "inline-flex h-6 min-w-6 items-center justify-center rounded-[7px] border border-b-2 bg-card px-1.5 font-sans text-caption font-medium text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

export function Separator({ className }: { className?: string }) {
  return <hr className={cn("h-px border-0 bg-border", className)} />;
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Chargement"
      className={cn(
        "inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent text-muted-foreground",
        className,
      )}
    />
  );
}

/** Ligne libellé / valeur, comme dans les Réglages iOS. */
export function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 text-callout">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{children}</span>
    </div>
  );
}

/** Pastille d'état (connecté, en cours…). */
export function StatusDot({ tone }: { tone: "positive" | "warning" | "destructive" | "neutral" }) {
  const color = {
    positive: "bg-positive",
    warning: "bg-warning",
    destructive: "bg-destructive",
    neutral: "bg-subtle",
  }[tone];
  return (
    <span className="relative inline-flex size-2">
      {tone === "positive" && (
        <span className={cn("absolute inset-0 animate-ping rounded-full opacity-40", color)} />
      )}
      <span className={cn("relative inline-flex size-2 rounded-full", color)} />
    </span>
  );
}

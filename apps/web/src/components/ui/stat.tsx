import { cn } from "@/lib/utils";

/** Chiffre clé : grand nombre, unité discrète, libellé en dessous. */
export function Stat({
  value,
  unit,
  label,
  className,
}: {
  value: React.ReactNode;
  unit?: string;
  label: string;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div className="flex items-baseline gap-1">
        <span className="font-display text-[2rem] leading-none font-semibold tracking-[-0.03em] tabular">
          {value}
        </span>
        {unit && <span className="text-callout font-medium text-muted-foreground">{unit}</span>}
      </div>
      <span className="text-caption text-muted-foreground">{label}</span>
    </div>
  );
}

"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

import { Segmented } from "@/components/ui/segmented";

const subscribe = () => () => {};

export function ThemeToggle({ withLabels = false }: { withLabels?: boolean }) {
  const { theme, setTheme } = useTheme();
  // Le thème n'est connu que côté navigateur : on évite un écart d'hydratation.
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const value = (mounted ? theme : "system") as "light" | "dark" | "system";
  const label = (icon: React.ReactNode, text: string) =>
    withLabels ? (
      <>
        {icon}
        {text}
      </>
    ) : (
      <>
        {icon}
        <span className="sr-only">{text}</span>
      </>
    );
  return (
    <Segmented
      ariaLabel="Apparence"
      value={value}
      onChange={setTheme}
      options={[
        { value: "light", label: label(<Sun className="size-3.5" />, "Clair") },
        { value: "dark", label: label(<Moon className="size-3.5" />, "Sombre") },
        { value: "system", label: label(<Monitor className="size-3.5" />, "Auto") },
      ]}
    />
  );
}

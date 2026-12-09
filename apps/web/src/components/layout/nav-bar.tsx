"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Accueil" },
  { href: "/upload", label: "Téléverser", soon: true },
  { href: "/settings", label: "Réglages" },
  { href: "/design", label: "Design" },
];

export function NavBar() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-nav backdrop-blur-xl backdrop-saturate-180">
      <nav className="mx-auto flex h-12 max-w-[1080px] items-center gap-6 px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2 text-[1.0625rem] font-semibold tracking-[-0.02em]">
          <Logo />
          Scout
        </Link>
        <ul className="-mr-2 ml-auto flex [scrollbar-width:none] items-center gap-1 overflow-x-auto text-[0.8125rem]">
          {LINKS.filter((l) => !l.soon).map((l) => {
            const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
            return (
              <li key={l.href} className="relative">
                <Link
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative block rounded-full px-3 py-1.5 transition-colors duration-200",
                    active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active"
                      className="absolute inset-0 rounded-full bg-secondary"
                      transition={{ type: "spring", stiffness: 420, damping: 38 }}
                    />
                  )}
                  <span className="relative">{l.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}

/** Marque : un cadre 9:16 sur un point, comme la caméra isolée. */
function Logo() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <rect x="7" y="2.5" width="10" height="19" rx="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="2.4" fill="var(--primary)" />
    </svg>
  );
}

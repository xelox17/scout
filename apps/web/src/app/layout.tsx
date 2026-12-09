import type { Metadata, Viewport } from "next";

import { NavBar } from "@/components/layout/nav-bar";
import { Providers } from "@/components/providers";

import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Scout", template: "%s · Scout" },
  description: "Analyse vidéo de matchs de football amateur, 100 % locale et gratuite.",
  appleWebApp: { capable: true, title: "Scout", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f5f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" suppressHydrationWarning className="h-full">
      <body className="flex min-h-full flex-col">
        <Providers>
          <NavBar />
          <main className="mx-auto w-full max-w-[1080px] flex-1 px-5 pt-10 pb-24 sm:px-8 sm:pt-16">
            {children}
          </main>
        </Providers>
      </body>
    </html>
  );
}

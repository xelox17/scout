import type { NextConfig } from "next";

// Adresse de l'API FastAPI locale (lancée par `just dev`).
const API_URL = process.env.SCOUT_API_URL ?? "http://127.0.0.1:8000";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Accès depuis l'iPhone sur le réseau de la maison (adresses privées).
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.16.*.*", "*.local"],
  async rewrites() {
    // Le front appelle /api/* ; Next relaie vers l'API. Un seul port à ouvrir.
    return [{ source: "/api/:path*", destination: `${API_URL}/:path*` }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

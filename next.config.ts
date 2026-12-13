import type { NextConfig } from "next";

/** Slugs de tópicos extintos -> slug do grupo que os absorveu (ver src/config/topicos.ts). */
const SLUGS_LEGADOS: Record<string, string> = {
  politica: "economia-politica",
  economia: "economia-politica",
  saude: "ciencia-saude",
  ciencia: "ciencia-saude",
  clima: "ciencia-saude",
  esportes: "cultura",
  outros: "cultura",
};

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // As imagens vêm do CDN do Beehiiv (The News) e de www.aljazeera.com/wp-content/uploads (og:image do Al Jazeera), em hotlink.
    remotePatterns: [
      { protocol: "https", hostname: "media.beehiiv.com" },
      { protocol: "https", hostname: "www.aljazeera.com" },
    ],
  },
  async redirects() {
    return [
      { source: "/edicoes", destination: "/resumos", permanent: true },
      { source: "/coletanea/:semana", destination: "/resumos/:semana", permanent: true },
      // Tópicos antigos (antes da reorganização em 8 grupos) -> grupo atual, inclusive /topicos/<slug>/<semana>.
      ...Object.entries(SLUGS_LEGADOS).flatMap(([antigo, novo]) => [
        { source: `/topicos/${antigo}`, destination: `/topicos/${novo}`, permanent: true },
        { source: `/topicos/${antigo}/:semana`, destination: `/topicos/${novo}/:semana`, permanent: true },
      ]),
    ];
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

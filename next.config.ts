import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // As imagens das histórias vêm direto do CDN do Beehiiv (hotlink, sem otimizador).
    remotePatterns: [{ protocol: "https", hostname: "media.beehiiv.com" }],
  },
  async redirects() {
    return [
      { source: "/edicoes", destination: "/resumos", permanent: true },
      { source: "/coletanea/:semana", destination: "/resumos/:semana", permanent: true },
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

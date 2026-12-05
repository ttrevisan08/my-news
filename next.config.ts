import type { NextConfig } from "next";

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

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Por enquanto a home e a lista de jogos. Temporario (307) para nao ficar em cache.
  redirects() {
    return [{ source: "/", destination: "/jogos", permanent: false }];
  },
  partialPrefetching: true,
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

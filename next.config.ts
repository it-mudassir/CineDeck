import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standard Next.js deployment target (Vercel auto-detects this).
  // The client app fetches TMDB either directly (visitor's own key) or via
  // the /api/tmdb proxy when TMDB_API_KEY is set on the server.
  cacheComponents: false,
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

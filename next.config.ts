import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The Lua scripts are read from disk at runtime; ship them with the API functions.
  outputFileTracingIncludes: {
    "/api/*": ["./src/lua/*.lua"],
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

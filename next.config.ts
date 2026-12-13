import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // MANVASAM is session-driven end to end: every portal reads the signed-in
  // user, and the catalogue is per-visitor. Partial prerendering has nothing
  // static to cache here and turns any library clock read into a build-time
  // failure, so it stays off until there is genuinely static content to split.
  cacheComponents: false,
  turbopack: {
    root: path.resolve(process.cwd()),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

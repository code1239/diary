import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The shared package ships TypeScript sources; let Next compile them.
  transpilePackages: ["@diary/shared"],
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

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Embedded Postgres (local dev) ships WASM + data files; load it from node_modules instead of bundling.
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Embedded Postgres (local dev) ships WASM + data files; load it from node_modules instead of bundling.
  serverExternalPackages: ["@electric-sql/pglite", "exceljs"],
  // BUSY Excel uploads go through a server action; allow up to 5 MB files (plus form overhead).
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
};

export default nextConfig;

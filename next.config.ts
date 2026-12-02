import type { NextConfig } from "next";

// Security headers for every response. Amplify has no headers setting, so they're set here.
const securityHeaders = [
  // Never allow the site (especially /admin) inside another site's frame: blocks clickjacking.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  // Send only the origin to other sites, never full paths with query strings.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Features the site never uses.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "X-Content-Type-Options", value: "nosniff" },
];

const nextConfig: NextConfig = {
  // Embedded Postgres (local dev) ships WASM + data files; load it from node_modules instead of bundling.
  serverExternalPackages: ["@electric-sql/pglite", "exceljs"],
  // BUSY Excel uploads go through a server action; allow up to 5 MB files (plus form overhead).
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;

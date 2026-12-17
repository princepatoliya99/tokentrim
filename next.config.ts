import type { NextConfig } from "next";

/**
 * Security headers (Phase 0).
 * CSP is intentionally deferred: a strict CSP needs the final list of
 * origins (Supabase, Resend is server-only, OG images, analytics) and is
 * added in the hardening phase with a report-only pass first, so it does
 * not break dev/build now. Documented in docs/DECISIONS.md.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  // Pin the workspace root to this project (a stray lockfile in a parent
  // directory otherwise makes Turbopack guess the wrong root).
  turbopack: { root: process.cwd() },
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;

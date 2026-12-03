import type { NextConfig } from "next";

/** Sent with every response (Phase 8 security hardening). */
const securityHeaders = [
  // Browsers must not guess file types (stops some content-injection tricks)
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Only our own pages may show this site in a frame (clickjacking protection)
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // Send only the domain (not full URLs with references or tokens) to other sites
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The site never needs the camera, microphone or location
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  // Always use HTTPS once visited (ignored on http://localhost)
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    serverActions: {
      // Image uploads in the staff console: lib/media.ts accepts up to 4 MB (the browser shrinks bigger
      // photos first). Hosts cap uploads at about 4.5 MB (Netlify: 6 MB request, ~4.5 MB of file; Vercel: 4.5 MB),
      // so raising this has no effect there.
      bodySizeLimit: "4.5mb",
    },
  },
  // Pages removed when the site moved to student + tourist visas (Nov 2026)
  async redirects() {
    return [
      { source: "/services/schooling-visa", destination: "/services/student-visa", permanent: true },
      { source: "/services/guardian-visa", destination: "/services/visitor-visa", permanent: true },
      { source: "/services/pr-pathways", destination: "/services", permanent: true },
      { source: "/destinations/:slug(australia|new-zealand|france)", destination: "/destinations", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        // Staff console: never framed, never stored in shared caches, never indexed
        source: "/admin/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Cache-Control", value: "no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};

export default nextConfig;

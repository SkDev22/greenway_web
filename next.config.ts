import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    serverActions: {
      // Image uploads in the staff console (lib/media.ts accepts up to 8 MB, then resizes to ~100–250 KB)
      bodySizeLimit: "9mb",
    },
  },
};

export default nextConfig;

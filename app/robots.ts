import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    // /admin is not listed here on purpose: robots.txt is public and would advertise it. Every console
    // page already has a "noindex" robots meta tag (app/admin/layout.tsx), which keeps it out of search.
    rules: [{ userAgent: "*", allow: "/" }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

import type { MetadataRoute } from "next";
import { getPosts } from "@/lib/blog-store";
import { services } from "@/lib/services";
import { SITE_URL, destinations } from "@/lib/site";

/** /sitemap.xml — every public page. Admin pages are excluded (and blocked in robots.ts). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPosts();
  const now = new Date();
  const page = (path: string, priority: number, changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] = "monthly") => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  });

  return [
    page("", 1, "weekly"),
    page("/services", 0.9),
    ...services.map((s) => page(`/services/${s.slug}`, 0.8)),
    page("/destinations", 0.9),
    ...destinations.map((d) => page(`/destinations/${d.slug}`, 0.8)),
    page("/eligibility", 0.8),
    page("/about", 0.7),
    page("/group", 0.6),
    page("/contact", 0.8),
    page("/blog", 0.7, "weekly"),
    ...posts.map((p) => ({ url: `${SITE_URL}/blog/${p.slug}`, lastModified: new Date(p.date), changeFrequency: "yearly" as const, priority: 0.6 })),
    page("/privacy", 0.2, "yearly"),
    page("/terms", 0.2, "yearly"),
  ];
}

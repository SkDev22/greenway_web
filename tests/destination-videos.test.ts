import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { destinationVideos } from "@/lib/destination-videos";
import { destinations } from "@/lib/site";

// The files always live in public/videos, even when NEXT_PUBLIC_VIDEO_BASE_URL serves them from elsewhere
const file = (slug: string, ext: "mp4" | "jpg") => path.join(process.cwd(), "public", "videos", `${slug}.${ext}`);

describe("destination videos", () => {
  it("are only listed for real destinations", () => {
    const slugs = new Set(destinations.map((d) => d.slug));
    for (const slug of Object.keys(destinationVideos)) expect(slugs, slug).toContain(slug);
  });

  it("have their video and still frame in public/videos", () => {
    for (const slug of Object.keys(destinationVideos)) {
      expect(existsSync(file(slug, "mp4")), `${slug}.mp4`).toBe(true);
      expect(existsSync(file(slug, "jpg")), `${slug}.jpg`).toBe(true);
    }
  });

  it("stay small enough for phones (under 3 MB each)", () => {
    for (const slug of Object.keys(destinationVideos)) {
      expect(statSync(file(slug, "mp4")).size, `${slug}.mp4`).toBeLessThan(3 * 1024 * 1024);
    }
  });
});

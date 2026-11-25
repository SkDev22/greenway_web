import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { destinationVideos, videoPoster, videoSrc } from "@/lib/destination-videos";
import { destinations } from "@/lib/site";

const publicFile = (url: string) => path.join(process.cwd(), "public", url);

describe("destination videos", () => {
  it("are only listed for real destinations", () => {
    const slugs = new Set(destinations.map((d) => d.slug));
    for (const slug of Object.keys(destinationVideos)) expect(slugs, slug).toContain(slug);
  });

  it("have their video and still frame in public/videos", () => {
    for (const slug of Object.keys(destinationVideos)) {
      expect(existsSync(publicFile(videoSrc(slug))), `${slug}.mp4`).toBe(true);
      expect(existsSync(publicFile(videoPoster(slug))), `${slug}.jpg`).toBe(true);
    }
  });

  it("stay small enough for phones (under 3 MB each)", () => {
    for (const slug of Object.keys(destinationVideos)) {
      expect(statSync(publicFile(videoSrc(slug))).size, `${slug}.mp4`).toBeLessThan(3 * 1024 * 1024);
    }
  });
});

/**
 * Makes the web versions of the destination videos shown on /destinations/<slug>.
 *
 *   Originals (full size, never deployed):  media-originals/videos/<Country name>.mp4   (git-ignored)
 *   Output (deployed):                      public/videos/<slug>.mp4 and public/videos/<slug>.jpg (still frame)
 *
 * Each video is cut to 12 seconds from `start`, resized to 1280×720, capped at 30 fps, sound removed,
 * and compressed (H.264, works in every browser) to roughly 1–3 MB.
 *
 * Needs ffmpeg: install it (https://ffmpeg.org), or point FFMPEG at a copy, e.g.
 *   FFMPEG=/path/to/ffmpeg node scripts/encode-destination-videos.mjs
 * Re-encode only some:  node scripts/encode-destination-videos.mjs japan egypt
 *
 * To add or change a video: put the original in media-originals/videos/, add or edit its line below,
 * run this script, then list the slug in lib/destination-videos.ts.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, statSync } from "node:fs";
import path from "node:path";

const FFMPEG = process.env.FFMPEG || "ffmpeg";
const SRC = "media-originals/videos";
const OUT = "public/videos";
const SECONDS = 12;

/** slug (matches lib/site.ts) → original file and where the best 12 seconds start */
const videos = [
  { slug: "japan", file: "Japan.mp4", start: 0 },
  { slug: "south-korea", file: "South Korea.mp4", start: 0 },
  { slug: "united-kingdom", file: "United Kingdom.mp4", start: 0 },
  { slug: "ireland", file: "Ireland.mp4", start: 40 }, // greener cliffs later in the flight
  { slug: "austria", file: "Austria.mp4", start: 0 },
  { slug: "canada", file: "Canada.mp4", start: 0 },
  { slug: "sweden", file: "Sweden.mp4", start: 50 }, // sailing boat and the old town
  { slug: "dubai", file: "Dubai (UAE).mp4", start: 0 },
  { slug: "malaysia", file: "Malaysia.mp4", start: 0 },
  { slug: "india", file: "India.mp4", start: 0 },
  { slug: "vietnam", file: "Vietnam.mp4", start: 0 },
  { slug: "china", file: "China.mp4", start: 0 },
  { slug: "thailand", file: "Thailand.mp4", start: 0 },
  { slug: "turkey", file: "Turkey.mp4", start: 0 },
  { slug: "egypt", file: "Egypt.mp4", start: 40 }, // the drone is closer to the pyramids
  { slug: "philippines", file: "Philippines.mp4", start: 22 }, // the turquoise lagoon
];

const only = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });

for (const v of videos) {
  if (only.length && !only.includes(v.slug)) continue;
  const src = path.join(SRC, v.file);
  if (!existsSync(src)) {
    console.warn(`skip ${v.slug}: ${src} not found`);
    continue;
  }
  const mp4 = path.join(OUT, `${v.slug}.mp4`);
  const jpg = path.join(OUT, `${v.slug}.jpg`);
  const run = (args) => execFileSync(FFMPEG, ["-v", "error", "-y", ...args], { stdio: "inherit" });

  run([
    "-ss", String(v.start), "-t", String(SECONDS), "-i", src,
    // 1280 wide, never more than 30 frames a second (fps keeps 24/25 fps sources as they are)
    "-vf", "scale=1280:-2:flags=lanczos,fps='min(30,source_fps)'",
    "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-profile:v", "high", "-pix_fmt", "yuv420p",
    // busy scenes (leaves, water, crowds) would otherwise reach 4–6 MB; this keeps every clip under ~2.7 MB
    "-maxrate", "1.8M", "-bufsize", "3.6M",
    "-movflags", "+faststart", // starts playing before the whole file has downloaded
    "-an", // no sound
    mp4,
  ]);
  // Still frame shown while the video loads, and to visitors who prefer reduced motion
  run(["-ss", String(v.start + 0.5), "-i", src, "-frames:v", "1", "-vf", "scale=1280:-2:flags=lanczos", "-q:v", "4", jpg]);

  const kb = (f) => Math.round(statSync(f).size / 1024);
  console.log(`${v.slug.padEnd(15)} ${String(kb(mp4)).padStart(5)} KB video, ${String(kb(jpg)).padStart(4)} KB still`);
}

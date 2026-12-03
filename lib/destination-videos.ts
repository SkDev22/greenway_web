/*
 * Short looping videos on the destination pages (/destinations/<slug>), between "Why <country>" and
 * "How we can help". Files: public/videos/<slug>.mp4 and <slug>.jpg (still frame), made from the originals in
 * media-originals/videos/ by scripts/encode-destination-videos.mjs. A destination without an entry here
 * simply shows no video.
 *
 * Clips are from Pexels (free for commercial use, no credit required: https://www.pexels.com/license/).
 */

export type DestinationVideo = {
  /** What the clip shows, for the caption and for screen readers */
  caption: string;
};

export const destinationVideos: Record<string, DestinationVideo> = {
  japan: { caption: "Mount Fuji rising above a town in Shizuoka" },
  "south-korea": { caption: "Gyeongbokgung Palace’s lake pavilion, Seoul" },
  "united-kingdom": { caption: "Tower Bridge on the River Thames, London" },
  ireland: { caption: "The Cliffs of Moher on Ireland’s west coast" },
  austria: { caption: "Hallstatt village beside its Alpine lake" },
  canada: { caption: "Downtown Toronto and the CN Tower" },
  sweden: { caption: "Stockholm’s old town and waterways" },
  dubai: { caption: "The Burj Khalifa at dusk, Dubai" },
  malaysia: { caption: "Kuala Lumpur skyline and the Petronas Towers" },
  india: { caption: "The Taj Mahal, Agra" },
  vietnam: { caption: "Limestone islands of Ha Long Bay" },
  china: { caption: "The Great Wall at golden hour" },
  thailand: { caption: "A Buddhist temple complex near Bangkok" },
  turkey: { caption: "Hot-air balloons over Cappadocia at sunrise" },
  egypt: { caption: "The Pyramids of Giza from the air" },
  philippines: { caption: "A hidden lagoon in Palawan" },
};

/**
 * Where the files are served from. Default: this website (public/videos). To save hosting bandwidth, upload
 * public/videos to a free Cloudflare R2 bucket and set NEXT_PUBLIC_VIDEO_BASE_URL to its public address
 * (e.g. https://videos.greenwayvisacenter.lk), then redeploy (docs/DEPLOYMENT-GUIDE.md, Step 6).
 */
const VIDEO_BASE = (process.env.NEXT_PUBLIC_VIDEO_BASE_URL || "/videos").replace(/\/$/, "");

export const videoSrc = (slug: string) => `${VIDEO_BASE}/${slug}.mp4`;
export const videoPoster = (slug: string) => `${VIDEO_BASE}/${slug}.jpg`;

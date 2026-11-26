import type { StaticImageData } from "next/image";
import officeImage from "@/public/images/hero-office.png";
import graduateImage from "@/public/images/ielts-graduate.png";
import newZealandImage from "@/public/images/destinations/new-zealand-auckland.png";
import { destinations } from "@/lib/site";

/*
 * Photos already on the website that an article can use as its cover, so staff don't have to upload one.
 * Keys are stored in the database (blog_posts.cover), so never rename or remove a key that's in use.
 */

export type CoverPhoto = { key: string; label: string; image: StaticImageData; position?: string };

export const COVER_LIBRARY: CoverPhoto[] = [
  { key: "office", label: "Our Kurunegala office", image: officeImage },
  { key: "graduate", label: "IELTS graduate", image: graduateImage, position: "center 20%" },
  ...destinations.flatMap((d) => (d.image ? [{ key: `dest:${d.slug}`, label: d.name, image: d.image.src, position: d.image.position }] : [])),
  { key: "new-zealand", label: "New Zealand", image: newZealandImage },
];

export function libraryCover(key: string): CoverPhoto | undefined {
  return COVER_LIBRARY.find((c) => c.key === key);
}

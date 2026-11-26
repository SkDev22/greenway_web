import "server-only";
import sharp, { type OutputInfo } from "sharp";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { blogPosts, media, promotions, teamMembers, testimonials } from "@/lib/db/schema";
import type { ImageRef } from "@/lib/cms/schema";

/*
 * Image uploads (popup, team, testimonials). Images are stored in the database after being
 * auto-rotated, resized to fit 1600×1600 and converted to WebP, so each is small.
 */

/**
 * Before processing. Vercel rejects any request body over 4.5 MB, so the server accepts at most 4 MB;
 * the upload field (components/admin/image-field.tsx) shrinks bigger photos in the browser first.
 */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

export class UploadError extends Error {}

export async function storeImage(file: File, alt: string, uploadedBy: string): Promise<ImageRef> {
  if (!ACCEPTED.includes(file.type)) throw new UploadError("Use a JPG, PNG or WebP image.");
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError("That image is too large (max 4 MB). Try a smaller photo or a screenshot of it.");

  let output: { data: Buffer; info: OutputInfo };
  try {
    output = await sharp(Buffer.from(await file.arrayBuffer()))
      .rotate() // respect phone camera orientation
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    throw new UploadError("That file couldn't be read as an image.");
  }

  const [row] = await db
    .insert(media)
    .values({
      data: output.data.toString("base64"),
      contentType: "image/webp",
      width: output.info.width,
      height: output.info.height,
      bytes: output.info.size,
      alt: alt.trim(),
      filename: file.name.slice(0, 200),
      uploadedBy,
    })
    .returning({ id: media.id });

  return { id: row.id, width: output.info.width, height: output.info.height, alt: alt.trim() };
}

/** Deletes an uploaded image if nothing uses it any more (called after replacing or removing a photo). */
export async function deleteMediaIfUnused(id: string | null | undefined) {
  if (!id) return;
  try {
    const ref = sql`${id}`;
    const [inTestimonials, inTeam, inPromos, inBlog] = await Promise.all([
      db.select({ id: testimonials.id }).from(testimonials).where(sql`${testimonials.photo}->>'id' = ${ref}`).limit(1),
      db.select({ id: teamMembers.id }).from(teamMembers).where(sql`${teamMembers.photo}->>'id' = ${ref}`).limit(1),
      db.select({ id: promotions.id }).from(promotions).where(and(eq(promotions.kind, "popup"), sql`${promotions.content}->'image'->>'id' = ${ref}`)).limit(1),
      db.select({ id: blogPosts.id }).from(blogPosts).where(sql`${blogPosts.cover}->'image'->>'id' = ${ref}`).limit(1),
    ]);
    if (inTestimonials.length || inTeam.length || inPromos.length || inBlog.length) return;
    await db.delete(media).where(eq(media.id, id));
  } catch (e) {
    console.error("[media] cleanup failed", e);
  }
}

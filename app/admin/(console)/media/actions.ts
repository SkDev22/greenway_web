"use server";

import { assertPermission, ForbiddenError } from "@/lib/auth-guard";
import type { ImageRef } from "@/lib/cms/schema";
import { storeImage, UploadError } from "@/lib/media";

export type UploadResult = { ok: true; image: ImageRef } | { ok: false; error: string };

/** Upload one image (Admin → Promotions / Website content). Resized and stored; returns its reference. */
export async function uploadImage(formData: FormData): Promise<UploadResult> {
  try {
    const actor = await assertPermission("content.manage");
    const file = formData.get("file");
    const alt = String(formData.get("alt") ?? "").trim();
    if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose an image first." };
    if (alt.length > 150) return { ok: false, error: "Keep the description under 150 characters." };
    return { ok: true, image: await storeImage(file, alt, actor.id) };
  } catch (e) {
    if (e instanceof ForbiddenError || e instanceof UploadError) return { ok: false, error: e.message };
    console.error("[media] upload failed", e);
    return { ok: false, error: "Upload failed. Please try again." };
  }
}

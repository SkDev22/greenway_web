import "server-only";
import { revalidatePath, updateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/settings";

/**
 * Call from admin server actions after saving public content: expires the cached data
 * and the pre-built pages that used it, so the next visitor sees the change immediately.
 */
export function refreshPublicSite(...tags: (keyof typeof CACHE_TAGS)[]) {
  for (const t of tags) updateTag(CACHE_TAGS[t]);
  // Every public page shows contact details in the header/footer, so rebuild them all.
  revalidatePath("/", "layout");
}

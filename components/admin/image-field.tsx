"use client";

import { useId, useRef, useState, useTransition } from "react";
import Image from "next/image";
import { uploadImage } from "@/app/admin/(console)/media/actions";
import { SpinnerIcon } from "@/components/icons";
import { adminControl } from "@/components/admin/ui";
import { mediaUrl, type ImageRef } from "@/lib/cms/schema";
import { cn } from "@/lib/utils";

/**
 * Pick and upload one image. The file is resized and stored on the server straight away;
 * the form then saves only the reference. A short description (alt text) is required for
 * screen readers, unless the photo is purely decorative.
 */
export function ImageField({ label, value, onChange, hint, aspect = "aspect-square", altRequired = true }: {
  label: string;
  value: ImageRef | null;
  onChange: (v: ImageRef | null) => void;
  hint?: string;
  aspect?: string;
  altRequired?: boolean;
}) {
  const id = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [alt, setAlt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const upload = () => {
    const file = fileRef.current?.files?.[0];
    if (!file) return setError("Choose an image first.");
    if (altRequired && !alt.trim()) return setError("Describe the image in a few words (for screen readers).");
    const fd = new FormData();
    fd.set("file", file);
    fd.set("alt", alt);
    start(async () => {
      setError(null);
      const r = await uploadImage(fd);
      if (!r.ok) return setError(r.error);
      onChange(r.image);
      setAlt("");
      if (fileRef.current) fileRef.current.value = "";
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold">{label}</span>
      {value ? (
        <div className="flex items-center gap-3">
          <div className={cn("relative w-24 shrink-0 overflow-hidden rounded-lg border border-[#E6E2D8] bg-[#F6F5F1]", aspect)}>
            <Image src={mediaUrl(value.id)} alt={value.alt} fill sizes="96px" className="object-cover" />
          </div>
          <div className="text-[13px] text-muted">
            {value.alt ? <>“{value.alt}”</> : "No description"}
            <span className="block">{value.width}×{value.height}px</span>
            <button type="button" onClick={() => onChange(null)} className="mt-1 font-semibold text-error underline">Remove photo</button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2 rounded-xl border border-dashed border-[#DAD5C8] bg-[#FBFAF6] p-3">
          <label htmlFor={`${id}-file`} className="sr-only">Image file</label>
          <input id={`${id}-file`} ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="text-sm file:mr-3 file:rounded-[8px] file:border-0 file:bg-white file:px-3 file:py-2 file:font-semibold" />
          <label htmlFor={`${id}-alt`} className="text-[13px] font-semibold">Description {altRequired ? "" : <span className="font-normal text-muted">(optional)</span>}</label>
          <div className="flex flex-wrap gap-2">
            <input id={`${id}-alt`} value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={150} placeholder="e.g. Nimali smiling outside the Kurunegala office" className={cn(adminControl, "min-w-0 flex-1")} />
            <button type="button" onClick={upload} disabled={pending} className={cn(adminControl, "inline-flex items-center gap-2 font-semibold hover:bg-white")}>
              {pending && <SpinnerIcon size={16} className="motion-safe:animate-spin" />}
              {pending ? "Uploading…" : "Upload"}
            </button>
          </div>
          {hint && <span className="text-[12px] text-muted">{hint}</span>}
        </div>
      )}
      {error && <span role="alert" className="text-[13px] text-error">{error}</span>}
    </div>
  );
}

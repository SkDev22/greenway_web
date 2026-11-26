"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { saveBlogPost, type BlogResult } from "@/app/admin/(console)/blog/actions";
import { BodyBlock } from "@/components/content/body-block";
import { ImageField } from "@/components/admin/image-field";
import { adminControl, Notice, Panel } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronDownIcon, CloseIcon } from "@/components/icons";
import { COVER_LIBRARY, libraryCover } from "@/lib/blog-covers";
import {
  BLOCK_LABELS,
  categories,
  categoryLabel,
  COVER_POSITIONS,
  formatDate,
  readMinutes,
  slugify,
  type BlogPostInput,
} from "@/lib/blog-schema";
import { mediaUrl } from "@/lib/cms/schema";
import type { Block } from "@/lib/content";
import { cn } from "@/lib/utils";

/*
 * Admin → Blog → New / Edit. An article is a title, summary, cover photo and a list of blocks
 * (paragraph, heading, bullet list, numbered list, tip box), the same pieces the website already uses.
 */

const input = adminControl;
const area = cn(adminControl, "h-auto py-2.5 leading-normal");

const NEW_BLOCK: Record<Block["type"], () => Block> = {
  p: () => ({ type: "p", text: "" }),
  h2: () => ({ type: "h2", text: "" }),
  ul: () => ({ type: "ul", items: [""] }),
  ol: () => ({ type: "ol", items: [""] }),
  tip: () => ({ type: "tip", title: "", text: "" }),
};

function Field({ label, error, hint, children, className }: { label: string; error?: string; hint?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("flex flex-col gap-1.5 text-sm font-semibold", className)}>
      {label}
      {children}
      {hint && !error && <span className="text-[12px] font-normal text-muted">{hint}</span>}
      {error && <span className="text-[13px] font-normal text-error">{error}</span>}
    </label>
  );
}

export function BlogEditor({ id, initial, wasPublished }: { id: string | null; initial: BlogPostInput; wasPublished: boolean }) {
  const router = useRouter();
  const [v, setV] = useState<BlogPostInput>(initial);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [result, setResult] = useState<BlogResult | null>(null);
  const [pending, start] = useTransition();
  // A new article's web address follows its title until someone edits the address by hand
  const [slugTouched, setSlugTouched] = useState(id !== null);
  const topRef = useRef<HTMLDivElement>(null);

  const dirty = JSON.stringify(v) !== saved;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = <K extends keyof BlogPostInput>(k: K, val: BlogPostInput[K]) => setV((x) => ({ ...x, [k]: val }));
  const err = (k: string) => (result && !result.ok ? result.fieldErrors?.[k] : undefined);

  const setBlocks = (fn: (b: Block[]) => Block[]) => setV((x) => ({ ...x, body: fn(x.body as Block[]) }));
  const updateBlock = (i: number, b: Block) => setBlocks((bs) => bs.map((x, j) => (j === i ? b : x)));
  const moveBlock = (i: number, by: number) =>
    setBlocks((bs) => {
      const j = i + by;
      if (j < 0 || j >= bs.length) return bs;
      const next = [...bs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  function save(status: "draft" | "published") {
    if (status === "published" && !wasPublished && !window.confirm("Publish this article? It will appear on the website straight away (or on its date, if that's in the future).")) return;
    const payload = { ...v, status };
    start(async () => {
      const r = await saveBlogPost(id, payload);
      setResult(r);
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      if (!r.ok) return;
      setV(payload);
      setSaved(JSON.stringify(payload));
      if (!id && r.id) router.replace(`/admin/blog/${r.id}?saved=1`);
      else router.refresh();
    });
  }

  const blocks = v.body as Block[];
  const blockError = (i: number) => err(`body.${i}.text`) ?? err(`body.${i}.items`) ?? err(`body.${i}.title`);

  return (
    <div ref={topRef} className="mt-6 flex scroll-mt-24 flex-col gap-4">
      {result && (result.ok ? result.message && <Notice tone="success">{result.message}</Notice> : <Notice tone="error">{result.error}</Notice>)}

      {/* Write / Preview, and the save buttons, stay at the top while scrolling */}
      <div className="sticky top-0 z-20 -mx-4 flex flex-wrap items-center gap-2 border-b border-[#E6E2D8] bg-[#F6F5F1]/95 px-4 py-3 backdrop-blur md:-mx-8 md:px-8">
        <div role="tablist" aria-label="Editor view" className="inline-flex rounded-[12px] border border-[#DAD5C8] bg-white p-1">
          {(["write", "preview"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cn("rounded-[9px] px-3.5 py-1.5 text-sm font-semibold", tab === t ? "bg-deep text-white" : "text-muted hover:text-heading")}
            >
              {t === "write" ? "Write" : "Preview"}
            </button>
          ))}
        </div>
        <span className="text-xs text-muted">{dirty ? "Unsaved changes" : id ? "All changes saved" : ""}</span>
        <div className="ml-auto flex flex-wrap gap-2">
          {wasPublished ? (
            <>
              <Button variant="outline" size="sm" disabled={pending} onClick={() => save("draft")}>
                Unpublish
              </Button>
              <Button size="sm" disabled={pending || (!dirty && !!id)} onClick={() => save("published")}>
                {pending ? "Saving…" : "Update article"}
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" size="sm" disabled={pending} onClick={() => save("draft")}>
                {pending ? "Saving…" : "Save draft"}
              </Button>
              <Button size="sm" disabled={pending} onClick={() => save("published")}>
                Publish
              </Button>
            </>
          )}
        </div>
      </div>

      {tab === "preview" ? (
        <Preview v={v} />
      ) : (
        <>
          <Panel title="Title and summary">
            <div className="flex flex-col gap-4">
              <Field label="Title" error={err("title")}>
                <input
                  value={v.title}
                  maxLength={120}
                  onChange={(e) => {
                    const title = e.target.value;
                    setV((x) => ({ ...x, title, slug: slugTouched ? x.slug : slugify(title) }));
                  }}
                  className={cn(input, "text-base")}
                  placeholder="e.g. How to prepare for your student visa interview"
                />
              </Field>
              <Field
                label="Summary"
                error={err("excerpt")}
                hint={`One or two sentences, shown on the article cards and in Google results. ${v.excerpt.length}/300`}
              >
                <textarea value={v.excerpt} rows={3} maxLength={300} onChange={(e) => set("excerpt", e.target.value)} className={area} />
              </Field>
            </div>
          </Panel>

          <Panel title="Details">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Category" error={err("category")}>
                <select value={v.category} onChange={(e) => set("category", e.target.value as BlogPostInput["category"])} className={input}>
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Date" error={err("publishedOn")} hint="Shown on the article. A future date publishes it on that day.">
                <input type="date" value={v.publishedOn} onChange={(e) => set("publishedOn", e.target.value)} className={input} />
              </Field>
              <Field label="Author" error={err("author")} className="lg:col-span-2">
                <input value={v.author} maxLength={80} onChange={(e) => set("author", e.target.value)} className={input} />
              </Field>
              <Field
                label="Web address"
                error={err("slug")}
                className="sm:col-span-2 lg:col-span-4"
                hint={
                  wasPublished && v.slug !== initial.slug
                    ? "Careful: links people already shared to the old address will stop working."
                    : "Made from the title. Lowercase letters, numbers and hyphens."
                }
              >
                <span className="flex items-center gap-0 overflow-hidden rounded-[10px] border border-[#DAD5C8] bg-[#F6F5F1] focus-within:border-primary">
                  <span className="pl-3 text-sm font-normal text-muted">/blog/</span>
                  <input
                    value={v.slug}
                    maxLength={80}
                    onChange={(e) => {
                      setSlugTouched(true);
                      set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
                    }}
                    className="h-11 min-w-0 flex-1 bg-white px-2 text-sm font-normal text-ink focus:outline-none"
                  />
                </span>
              </Field>
            </div>
          </Panel>

          <CoverPanel v={v} set={set} error={err("cover") ?? err("cover.image")} />

          <Panel title="Article" description="Build the article from blocks. Use headings to split it into sections: they also make the “On this page” list.">
            {err("body") && <p className="mb-3 text-[13px] text-error">{err("body")}</p>}
            <ol className="flex flex-col gap-3">
              {blocks.map((b, i) => (
                <li key={i} className="rounded-xl border border-[#E6E2D8] bg-[#FBFAF6] p-3 md:p-4">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="text-xs font-semibold tracking-[.06em] text-muted uppercase">{BLOCK_LABELS[b.type]}</span>
                    <span className="ml-auto flex items-center gap-1">
                      <button type="button" onClick={() => moveBlock(i, -1)} disabled={i === 0} aria-label={`Move block ${i + 1} up`} className="inline-flex size-8 items-center justify-center rounded-md border border-[#DAD5C8] bg-white disabled:opacity-40">
                        <ChevronDownIcon size={16} className="rotate-180" />
                      </button>
                      <button type="button" onClick={() => moveBlock(i, 1)} disabled={i === blocks.length - 1} aria-label={`Move block ${i + 1} down`} className="inline-flex size-8 items-center justify-center rounded-md border border-[#DAD5C8] bg-white disabled:opacity-40">
                        <ChevronDownIcon size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setBlocks((bs) => bs.filter((_, j) => j !== i))}
                        aria-label={`Remove block ${i + 1}`}
                        className="inline-flex size-8 items-center justify-center rounded-md border border-[#DAD5C8] bg-white text-error"
                      >
                        <CloseIcon size={16} />
                      </button>
                    </span>
                  </div>
                  <BlockFields block={b} onChange={(nb) => updateBlock(i, nb)} index={i} />
                  {blockError(i) && <p className="mt-1.5 text-[13px] text-error">{blockError(i)}</p>}
                </li>
              ))}
            </ol>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-heading">Add:</span>
              {(Object.keys(NEW_BLOCK) as Block["type"][]).map((t) => (
                <button key={t} type="button" onClick={() => setBlocks((bs) => [...bs, NEW_BLOCK[t]()])} className={cn(input, "h-9 font-semibold hover:bg-[#F6F5F1]")}>
                  + {BLOCK_LABELS[t]}
                </button>
              ))}
            </div>
          </Panel>

          <p className="text-xs text-muted">
            Articles are general guidance. Have a consultant check facts like fees and requirements before publishing.{" "}
            <Link href="/admin/blog">Back to all articles</Link>
          </p>
        </>
      )}
    </div>
  );
}

function BlockFields({ block, onChange, index }: { block: Block; onChange: (b: Block) => void; index: number }) {
  const label = `${BLOCK_LABELS[block.type]} ${index + 1}`;
  switch (block.type) {
    case "p":
      return <textarea aria-label={label} value={block.text} rows={4} maxLength={3000} onChange={(e) => onChange({ ...block, text: e.target.value })} className={cn(area, "w-full")} placeholder="Write a paragraph…" />;
    case "h2":
      return <input aria-label={label} value={block.text} maxLength={120} onChange={(e) => onChange({ ...block, text: e.target.value })} className={cn(input, "w-full font-semibold")} placeholder="Section heading" />;
    case "ul":
    case "ol":
      return (
        <>
          <textarea
            aria-label={label}
            value={block.items.join("\n")}
            rows={Math.max(3, block.items.length + 1)}
            onChange={(e) => onChange({ ...block, items: e.target.value.split("\n") })}
            className={cn(area, "w-full")}
            placeholder={"First point\nSecond point\nThird point"}
          />
          <span className="mt-1 block text-[12px] text-muted">One point per line.</span>
        </>
      );
    case "tip":
      return (
        <div className="flex flex-col gap-2">
          <input aria-label={`${label} title`} value={block.title} maxLength={80} onChange={(e) => onChange({ ...block, title: e.target.value })} className={cn(input, "w-full font-semibold")} placeholder="Tip title, e.g. Not sure which test you need?" />
          <textarea aria-label={`${label} text`} value={block.text} rows={3} maxLength={600} onChange={(e) => onChange({ ...block, text: e.target.value })} className={cn(area, "w-full")} placeholder="The tip itself" />
        </div>
      );
  }
}

function coverSrc(v: BlogPostInput) {
  if (v.cover.kind === "upload") return { src: mediaUrl(v.cover.image.id), blur: undefined };
  const photo = libraryCover(v.cover.key);
  return photo ? { src: photo.image.src, blur: photo.image.blurDataURL } : null;
}

function CoverPanel({ v, set, error }: { v: BlogPostInput; set: <K extends keyof BlogPostInput>(k: K, val: BlogPostInput[K]) => void; error?: string }) {
  const [source, setSource] = useState<"library" | "upload">(v.cover.kind);
  const current = coverSrc(v);
  const positions = useMemo(
    () => (COVER_POSITIONS.some((p) => p.value === v.coverPosition) ? COVER_POSITIONS : [{ value: v.coverPosition, label: "Best fit for this photo" }, ...COVER_POSITIONS]),
    [v.coverPosition],
  );

  return (
    <Panel title="Cover photo" description="Shown at the top of the article and on its card. Wide photos (landscape) work best.">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-3">
          <div role="radiogroup" aria-label="Cover source" className="flex flex-wrap gap-2">
            {(
              [
                ["library", "Choose a photo from the website"],
                ["upload", "Upload a new photo"],
              ] as const
            ).map(([k, text]) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={source === k}
                onClick={() => setSource(k)}
                className={cn(input, "h-9 font-semibold", source === k && "border-primary bg-mint text-heading")}
              >
                {text}
              </button>
            ))}
          </div>

          {source === "library" ? (
            <ul className="grid max-h-[340px] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4 xl:grid-cols-5">
              {COVER_LIBRARY.map((c) => {
                const selected = v.cover.kind === "library" && v.cover.key === c.key;
                return (
                  <li key={c.key}>
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        set("cover", { kind: "library", key: c.key });
                        if (c.position) set("coverPosition", c.position);
                      }}
                      className={cn("group block w-full overflow-hidden rounded-lg border-2 text-left", selected ? "border-primary" : "border-transparent hover:border-[#DAD5C8]")}
                    >
                      <span className="relative block aspect-video bg-[#EEE]">
                        <Image src={c.image} alt="" fill sizes="140px" className="object-cover" style={{ objectPosition: c.position }} />
                      </span>
                      <span className="block truncate px-1 py-1 text-[12px] text-muted">{c.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <ImageField
              label="Upload"
              aspect="aspect-video"
              value={v.cover.kind === "upload" ? v.cover.image : null}
              onChange={(img) => (img ? set("cover", { kind: "upload", image: img }) : set("cover", { kind: "library", key: "office" }))}
              hint="JPG, PNG or WebP. Large phone photos are resized automatically."
            />
          )}
          {error && <p className="text-[13px] text-error">{error}</p>}
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold">How it will look</span>
          <span className="relative block aspect-video overflow-hidden rounded-xl bg-deep">
            {current && <Image src={current.src} alt="" fill sizes="320px" className="object-cover" style={{ objectPosition: v.coverPosition }} />}
          </span>
          <Field label="Which part of the photo to show">
            <select value={v.coverPosition} onChange={(e) => set("coverPosition", e.target.value)} className={input}>
              {positions.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </div>
    </Panel>
  );
}

/** Roughly what the article page shows, so staff can check before publishing */
function Preview({ v }: { v: BlogPostInput }) {
  const cover = coverSrc(v);
  const blocks = (v.body as Block[]).map((b) => (b.type === "ul" || b.type === "ol" ? { ...b, items: b.items.filter((x) => x.trim()) } : b));
  return (
    <article className="rounded-2xl border border-[#E6E2D8] bg-background p-5 md:p-10">
      <div className="max-w-180">
        <div className="flex flex-wrap items-center gap-2.5 text-sm text-muted">
          <Badge variant="mint">{categoryLabel(v.category)}</Badge>
          {v.publishedOn && <time>{formatDate(v.publishedOn)}</time>}
          <span aria-hidden="true">·</span>
          <span>{readMinutes(blocks)} min read</span>
          {v.status === "draft" && <Badge variant="neutral">Draft preview</Badge>}
        </div>
        <h1 className="mt-4 font-display text-[clamp(28px,4vw,44px)] leading-[1.08] font-bold text-heading">{v.title || "Untitled article"}</h1>
        {v.excerpt && <p className="mt-4 text-lg leading-relaxed text-muted">{v.excerpt}</p>}
        <p className="mt-3 text-sm font-semibold text-heading">{v.author}</p>
      </div>
      <div className="relative mt-6 aspect-[16/9] max-w-[860px] overflow-hidden rounded-3xl bg-deep">
        {cover && <Image src={cover.src} alt="" fill sizes="860px" className="object-cover" style={{ objectPosition: v.coverPosition }} />}
      </div>
      <div className="mt-8 max-w-180">
        {blocks.length ? blocks.map((b, i) => <BodyBlock key={i} block={b} />) : <p className="text-muted">The article has no content yet.</p>}
      </div>
    </article>
  );
}

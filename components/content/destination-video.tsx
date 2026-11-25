"use client";

import { useEffect, useRef, useState } from "react";
import { PauseIcon, PlayIcon } from "@/components/icons";
import { videoPoster, videoSrc } from "@/lib/destination-videos";

/**
 * Silent, looping clip of a destination (lib/destination-videos.ts).
 *
 * - Nothing is downloaded until the block is near the screen (preload="none"); it plays only while visible.
 * - Visitors who ask for reduced motion, or have "save data" on, see the still frame; they can press play.
 * - A pause button, because anything moving for more than 5 seconds must be pausable (WCAG 2.2.2).
 */
export function DestinationVideo({ slug, name, caption }: { slug: string; name: string; caption: string }) {
  const wrapRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  // The visitor pressed pause (or prefers no motion): don't restart it on scroll
  const heldRef = useRef(false);

  useEffect(() => {
    const video = videoRef.current;
    const wrap = wrapRef.current;
    if (!video || !wrap) return;

    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || conn?.saveData) heldRef.current = true;

    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          // play() can be refused (e.g. the browser's own autoplay rules); the still frame stays, which is fine
          if (!heldRef.current) video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(wrap);

    return () => {
      observer.disconnect();
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
    };
  }, []);

  function toggle() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      heldRef.current = false;
      video.play().catch(() => {});
    } else {
      heldRef.current = true;
      video.pause();
    }
  }

  return (
    <figure ref={wrapRef} className="relative overflow-hidden rounded-3xl bg-deep">
      <video
        ref={videoRef}
        className="aspect-[4/3] w-full object-cover sm:aspect-video lg:aspect-[21/9]"
        src={videoSrc(slug)}
        poster={videoPoster(slug)}
        muted
        loop
        playsInline
        preload="none"
        disablePictureInPicture
        aria-label={`Video: ${caption}`}
      />
      {/* Darkens the bottom so the caption is readable over any footage */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-[linear-gradient(180deg,transparent,rgb(8_40_30/0.75))]"
      />
      <figcaption className="absolute bottom-4 left-4 right-20 text-white md:bottom-6 md:left-7">
        <span className="block text-xs font-semibold tracking-[.1em] text-gold-light uppercase md:text-[13px]">
          A glimpse of {name}
        </span>
        <span className="mt-1 block font-display text-lg leading-snug font-semibold md:text-2xl">{caption}</span>
      </figcaption>
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? `Pause the ${name} video` : `Play the ${name} video`}
        className="absolute right-4 bottom-4 inline-flex size-11 items-center justify-center rounded-full bg-white/90 text-deep shadow-sm transition-colors hover:bg-white md:right-6 md:bottom-6 md:size-12"
      >
        {playing ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
      </button>
    </figure>
  );
}

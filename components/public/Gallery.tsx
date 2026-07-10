"use client";

import { useEffect, useRef } from "react";
import type { GalleryItem } from "@/lib/types";
import { Reveal } from "@/components/Reveal";

function ReelVideo({
  src,
  poster,
  alt,
}: {
  src: string;
  poster: string | null;
  alt: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;

    // Force a visible first frame even before it plays, so a video card is
    // NEVER a black rectangle (e.g. off-screen cards on a mobile carousel).
    const showFrame = () => {
      try {
        if (v.currentTime === 0) v.currentTime = 0.1;
      } catch {
        /* ignore */
      }
    };
    v.addEventListener("loadeddata", showFrame);

    const io = new IntersectionObserver(
      (entries) => {
        const e = entries[0];
        if (!e) return;
        if (e.isIntersecting) v.play().catch(() => {});
        else v.pause();
      },
      { threshold: 0.4 },
    );
    io.observe(v);
    return () => {
      io.disconnect();
      v.removeEventListener("loadeddata", showFrame);
    };
  }, []);

  return (
    <div className="relative h-full w-full bg-surface">
      {/* Poster underneath (if any) for an instant image. The video sits on top
          and is ALWAYS visible — its own first frame shows when there's no
          poster, so a card is never a black rectangle. */}
      {poster ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={poster}
          alt={alt}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : null}
      <video
        ref={ref}
        poster={poster ?? undefined}
        muted
        loop
        playsInline
        preload="metadata"
        disablePictureInPicture
        aria-label={alt}
        className="absolute inset-0 h-full w-full object-cover"
      >
        <source src={src} type="video/mp4" />
      </video>
    </div>
  );
}

export function Gallery({
  items,
  barberName,
}: {
  items: GalleryItem[];
  barberName: string;
}) {
  if (!items.length) return null;

  const alt = `Trabajo de ${barberName}`;

  return (
    <section className="relative py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal>
          <span className="eyebrow text-accent">El trabajo</span>
          <h2 className="display mt-3 text-4xl text-ink sm:text-5xl">
            Cortes que hablan
            <br />
            por sí solos
          </h2>
          <p className="mt-4 max-w-md text-sm text-muted">
            Un vistazo a lo que sale del sillón. Fades, texturizados y diseños.
          </p>
        </Reveal>
      </div>

      <div className="no-scrollbar mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-2 sm:mt-12">
        {items.map((item, i) => (
          <Reveal
            key={item.id}
            delay={i * 60}
            className="w-[68vw] max-w-[260px] shrink-0 snap-center sm:w-[280px]"
          >
            <div className="aspect-[4/5] overflow-hidden rounded-[1.5rem] border border-white/10 bg-surface shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)]">
              {item.type === "video" ? (
                <ReelVideo src={item.url} poster={item.poster_url} alt={alt} />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.url}
                  alt={alt}
                  className="h-full w-full object-cover"
                />
              )}
            </div>
          </Reveal>
        ))}
        <div className="w-2 shrink-0" aria-hidden />
      </div>
    </section>
  );
}

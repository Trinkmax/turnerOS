"use client";

import { useEffect, useState } from "react";
import { ArrowRight } from "@/components/icons";

export function PublicHeader({
  logoUrl,
  studioName,
  topOffset = 0,
}: {
  logoUrl: string | null;
  studioName: string;
  /** Push the header down (e.g. below a preview banner). */
  topOffset?: number;
}) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        setShown(window.scrollY > window.innerHeight * 0.72);
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className="fixed inset-x-0 z-40 flex justify-center px-4 transition-[transform,opacity] duration-500 ease-[var(--ease-out)]"
      style={{
        top: topOffset,
        transform: shown ? "translateY(0)" : "translateY(-120%)",
        opacity: shown ? 1 : 0,
        pointerEvents: shown ? "auto" : "none",
      }}
    >
      <div className="mt-3 flex w-full max-w-3xl items-center justify-between gap-4 rounded-full border border-white/10 bg-black/60 py-2.5 pl-5 pr-2.5 backdrop-blur-xl">
        <a href="#top" className="flex min-w-0 items-center" aria-label={studioName}>
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt={studioName}
              className="h-6 w-auto max-w-[9rem] object-contain opacity-95"
            />
          ) : (
            <span className="display truncate text-lg text-ink">{studioName}</span>
          )}
        </a>
        <a
          href="#reservar"
          className="pressable group inline-flex shrink-0 items-center gap-2 rounded-full bg-ink py-2 pl-4 pr-2 text-sm font-semibold text-bg"
        >
          Reservar
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-bg text-ink transition-transform duration-300 ease-[var(--ease-out)] group-hover:translate-x-0.5">
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </a>
      </div>
    </header>
  );
}

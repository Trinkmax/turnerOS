"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Scroll-entry wrapper. Content renders VISIBLE by default, so it never stays
 * hidden if JS is slow, fails, or hydration is disrupted. On mount, if the
 * element is still below the fold, it "arms" the hidden state and reveals it
 * with a fade+rise once it enters the viewport.
 *
 * Reveal is triggered by an IntersectionObserver AND a passive scroll/hashchange
 * fallback that self-removes — so instant jumps (anchor links like #reservar,
 * browser scroll restoration) can never leave a section stuck hidden.
 */
export function Reveal({
  children,
  delay = 0,
  className = "",
  as: Tag = "div",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "section" | "li" | "span";
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [armed, setArmed] = useState(false);
  const [inview, setInview] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const inViewport = () => {
      const r = el.getBoundingClientRect();
      return r.top < window.innerHeight * 0.92 && r.bottom > 0;
    };

    // Already on screen (or reduced motion): leave visible, no animation.
    if (reduce || inViewport()) return;

    setArmed(true);

    let done = false;
    const reveal = () => {
      if (done) return;
      done = true;
      setInview(true);
      cleanup();
    };
    const onScroll = () => {
      if (inViewport()) reveal();
    };

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) reveal();
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("hashchange", onScroll);

    function cleanup() {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("hashchange", onScroll);
    }
    return cleanup;
  }, []);

  const Comp = Tag as "div";
  return (
    <Comp
      ref={ref as React.Ref<HTMLDivElement>}
      className={`reveal ${armed ? "armed" : ""} ${className}`}
      data-inview={inview}
      style={{ ["--reveal-delay" as string]: `${delay}ms` }}
    >
      {children}
    </Comp>
  );
}

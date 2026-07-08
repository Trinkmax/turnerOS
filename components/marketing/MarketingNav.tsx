"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PLATFORM } from "@/lib/platform";
import { cn } from "@/lib/cn";
import { ArrowRight } from "@/components/icons";

/**
 * Sticky product nav for the turnerOS marketing site. Always visible (it holds
 * the primary conversion CTA); it gains a blurred, bordered pill background once
 * the user scrolls past the hero fold. Mobile stays deliberately clean: logo +
 * a single compact CTA. "Ingresar" appears from `sm` up.
 */
export function MarketingNav() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        setScrolled(window.scrollY > 24);
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 sm:px-4">
      <nav
        className={cn(
          "flex w-full max-w-5xl items-center justify-between gap-3 rounded-full border py-2 pl-4 pr-2 transition-all duration-500 ease-[var(--ease-out)] sm:pl-5",
          scrolled
            ? "border-white/10 bg-black/60 backdrop-blur-xl"
            : "border-transparent bg-transparent",
        )}
      >
        <Link href="/" className="flex items-center" aria-label={PLATFORM.name}>
          <img
            src={PLATFORM.logo}
            alt={PLATFORM.name}
            className="h-5 w-auto invert sm:h-[1.35rem]"
          />
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/login"
            className="pressable hidden rounded-full px-3 py-2 text-sm font-medium text-muted transition-colors hover:text-ink sm:inline-flex"
          >
            Ingresar
          </Link>
          <Link
            href="/signup"
            className="pressable group inline-flex items-center gap-2 rounded-full bg-ink py-2 pl-4 pr-2 text-sm font-semibold text-bg"
          >
            <span className="whitespace-nowrap">Creá tu turnero</span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-bg text-ink transition-transform duration-300 ease-[var(--ease-out)] group-hover:translate-x-0.5">
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        </div>
      </nav>
    </header>
  );
}

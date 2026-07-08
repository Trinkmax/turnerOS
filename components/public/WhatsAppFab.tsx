"use client";

import { useEffect, useState } from "react";
import { waHref } from "@/lib/format";
import { WhatsApp } from "@/components/icons";

export function WhatsAppFab({
  whatsapp,
  barberName,
}: {
  whatsapp: string;
  barberName: string;
}) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        setShown(window.scrollY > window.innerHeight * 0.9);
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!whatsapp) return null;

  return (
    <a
      href={waHref(whatsapp, `Hola ${barberName}! Quería sacar un turno.`)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribime por WhatsApp"
      className="pressable fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-[#0b0b0c]/90 backdrop-blur-md transition-[transform,opacity] duration-500 ease-[var(--ease-out)]"
      style={{
        transform: shown ? "scale(1)" : "scale(0.7)",
        opacity: shown ? 1 : 0,
        pointerEvents: shown ? "auto" : "none",
        boxShadow: "0 12px 40px -8px rgba(0,0,0,0.8)",
      }}
    >
      <span className="absolute inset-0 rounded-full ring-1 ring-white/20 live-dot" />
      <WhatsApp className="h-6 w-6 text-ink" />
    </a>
  );
}

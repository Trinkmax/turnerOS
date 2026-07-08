"use client";

import { useEffect, useRef } from "react";
import { mapsHref, waHref } from "@/lib/format";
import { ArrowRight, MapPin, WhatsApp } from "@/components/icons";

export type HeroTenant = {
  studio_name: string;
  barber_name: string;
  tagline: string;
  city: string;
  whatsapp: string;
  address_line: string;
  maps_query: string;
  logo_url: string | null;
  hero_video_url: string | null;
  hero_poster_url: string | null;
  hero_position: string;
};

export function PublicHero({ tenant }: { tenant: HeroTenant }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    // Some mobile browsers need an explicit play() nudge after mount.
    const v = videoRef.current;
    if (!v) return;
    v.play().catch(() => {});
  }, []);

  const addressLine = [tenant.address_line, tenant.studio_name]
    .filter(Boolean)
    .join(" · ");

  return (
    <section
      id="top"
      className="relative flex min-h-[100dvh] flex-col items-center justify-end overflow-hidden"
    >
      {/* Background media */}
      {tenant.hero_video_url ? (
        <video
          ref={videoRef}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: tenant.hero_position }}
          poster={tenant.hero_poster_url ?? undefined}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          disablePictureInPicture
          aria-hidden
        >
          <source src={tenant.hero_video_url} type="video/mp4" />
        </video>
      ) : tenant.hero_poster_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={tenant.hero_poster_url}
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: tenant.hero_position }}
        />
      ) : (
        <div className="absolute inset-0" aria-hidden>
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(120% 90% at 50% 0%, rgba(255,255,255,0.05) 0%, transparent 55%), linear-gradient(180deg, #0a0a0b 0%, #060606 60%)",
            }}
          />
          <div
            className="absolute left-1/2 top-[18%] h-[46vh] w-[130vw] -translate-x-1/2 opacity-60"
            style={{
              background:
                "radial-gradient(50% 50% at 50% 50%, color-mix(in srgb, var(--color-accent) 22%, transparent) 0%, transparent 70%)",
            }}
          />
        </div>
      )}

      {/* Scrims */}
      <div className="absolute inset-0 bg-bg/25" />
      <div className="absolute inset-0 bg-gradient-to-b from-bg/70 via-bg/40 to-bg" />
      <div className="absolute inset-0 bg-gradient-to-t from-bg via-transparent to-transparent" />
      <div
        className="absolute -bottom-1/4 left-1/2 h-[60vh] w-[120vw] -translate-x-1/2 opacity-40"
        style={{
          background:
            "radial-gradient(50% 50% at 50% 50%, color-mix(in srgb, var(--color-accent) 16%, transparent) 0%, transparent 70%)",
        }}
      />

      {/* Content */}
      <div className="relative z-10 flex w-full max-w-xl flex-col items-center px-6 pb-16 text-center sm:pb-24">
        <span className="eyebrow mb-6 inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-ink/80 backdrop-blur-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-accent live-dot" />
          {tenant.city ? `Barbería · ${tenant.city}` : "Barbería"}
        </span>

        {tenant.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={tenant.logo_url}
            alt={tenant.studio_name || tenant.barber_name}
            className="max-h-40 w-[min(78vw,26rem)] object-contain drop-shadow-[0_2px_34px_rgba(0,0,0,0.6)]"
          />
        ) : (
          <h1 className="display text-balance text-5xl text-ink drop-shadow-[0_2px_34px_rgba(0,0,0,0.6)] sm:text-7xl">
            {tenant.studio_name || tenant.barber_name}
          </h1>
        )}

        {tenant.tagline && (
          <p className="display mt-6 text-2xl text-ink sm:text-3xl">
            {tenant.tagline}
          </p>
        )}
        <p className="mt-3 max-w-sm text-balance text-sm leading-relaxed text-ink/70">
          Elegí el día y la hora, y listo — tu lugar queda reservado en segundos.
        </p>

        {/* CTAs */}
        <div className="mt-8 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:items-center">
          <a
            href="#reservar"
            className="pressable group inline-flex items-center justify-center gap-3 rounded-full bg-ink py-4 pl-7 pr-3 text-base font-semibold text-bg shadow-[0_10px_40px_-8px_rgba(0,0,0,0.7)]"
          >
            Reservar turno
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-bg text-ink transition-transform duration-300 ease-[var(--ease-out)] group-hover:translate-x-1 group-hover:-translate-y-[1px]">
              <ArrowRight className="h-4 w-4" />
            </span>
          </a>
          {tenant.whatsapp && (
            <a
              href={waHref(
                tenant.whatsapp,
                `Hola ${tenant.barber_name}! Quería consultar por un turno.`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="pressable inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 py-4 text-base font-medium text-ink backdrop-blur-sm hover:bg-white/10"
            >
              <WhatsApp className="h-4 w-4 text-accent" />
              WhatsApp
            </a>
          )}
        </div>

        {/* Address */}
        {addressLine &&
          (tenant.maps_query ? (
            <a
              href={mapsHref(tenant.maps_query)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-7 inline-flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-ink"
            >
              <MapPin className="h-3.5 w-3.5" />
              {addressLine}
            </a>
          ) : (
            <span className="mt-7 inline-flex items-center gap-1.5 text-xs text-muted">
              <MapPin className="h-3.5 w-3.5" />
              {addressLine}
            </span>
          ))}
      </div>

      {/* Scroll cue */}
      <div className="relative z-10 mb-6 h-9 w-px overflow-hidden bg-white/15">
        <span className="absolute inset-x-0 top-0 h-3 w-px animate-[float-slow_1.8s_ease-in-out_infinite] bg-accent" />
      </div>
    </section>
  );
}

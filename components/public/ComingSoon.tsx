import Link from "next/link";
import { PLATFORM } from "@/lib/platform";
import { Scissors } from "@/components/icons";

/** Prettify a slug for display: "juan-barber" → "Juan Barber". */
function prettySlug(slug: string): string {
  return slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function ComingSoon({
  slug,
  studioName,
  logoUrl,
}: {
  slug: string;
  studioName?: string;
  logoUrl?: string | null;
}) {
  const title = studioName || prettySlug(slug);

  return (
    <main className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden px-6 text-center">
      {/* Ambient glow */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/3 h-[50vh] w-[130vw] -translate-x-1/2 opacity-50"
        style={{
          background:
            "radial-gradient(50% 50% at 50% 50%, rgba(201,200,207,0.12) 0%, transparent 70%)",
        }}
        aria-hidden
      />

      <div className="relative z-10 flex flex-col items-center">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logoUrl}
            alt={title}
            className="max-h-24 w-[min(70vw,18rem)] object-contain opacity-95"
          />
        ) : (
          <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-accent">
            <Scissors className="h-7 w-7" />
          </span>
        )}

        <span className="eyebrow mt-8 text-accent">Próximamente</span>
        <h1 className="display mt-4 text-balance text-4xl text-ink sm:text-5xl">
          {title}
        </h1>
        <p className="mt-5 max-w-sm text-balance text-sm leading-relaxed text-muted">
          Estamos preparando este turnero. En breve vas a poder reservar tu turno
          online, las 24 horas.
        </p>
      </div>

      {/* Footer */}
      <div className="absolute inset-x-0 bottom-8 z-10 flex justify-center">
        <Link
          href="/"
          className="group inline-flex items-center gap-1.5 text-xs text-faint transition-colors hover:text-muted"
        >
          <span>Hecho con</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={PLATFORM.logo}
            alt={PLATFORM.name}
            className="h-3.5 w-auto opacity-70 invert transition-opacity group-hover:opacity-100"
          />
        </Link>
      </div>
    </main>
  );
}

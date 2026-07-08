import { Reveal } from "@/components/Reveal";
import { ArrowRight, Eye, Sparkle } from "@/components/icons";
import { CtaLink } from "./ui";

/**
 * Marketing hero. Cinematic typographic statement + a big glowing "Ver demo"
 * button that opens the live demo turnero (/demo).
 */
export function Hero() {
  return (
    <section
      id="top"
      className="relative overflow-hidden px-5 pb-24 pt-28 sm:pt-36 sm:pb-32"
    >
      {/* Ambient glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 h-[70vh] w-[130vw] -translate-x-1/2 opacity-70"
        style={{
          background:
            "radial-gradient(50% 50% at 50% 20%, rgba(201,200,207,0.10) 0%, transparent 70%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-bg"
      />

      <div className="relative mx-auto flex max-w-3xl flex-col items-center text-center">
        <Reveal>
          <span className="eyebrow inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-ink/80 backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-accent live-dot" />
            Turnos online para tu barbería
          </span>
        </Reveal>

        <Reveal delay={80}>
          <h1 className="display mt-7 text-[2.75rem] leading-[0.98] text-ink sm:text-6xl md:text-7xl">
            El turnero que hace ver{" "}
            <span className="text-accent">profesional</span> a tu barbería.
          </h1>
        </Reveal>

        <Reveal delay={160}>
          <p className="mx-auto mt-6 max-w-xl text-balance text-base leading-relaxed text-muted sm:text-lg">
            Tu marca, tus fotos y videos, y tu link propio{" "}
            <span className="whitespace-nowrap text-ink">turneros.net/tunombre</span>.
            Tus clientes reservan solos las 24 horas, sin llamados ni WhatsApp a
            mano.
          </p>
        </Reveal>

        <Reveal delay={240}>
          <div className="mt-9 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:items-center">
            <CtaLink href="/signup">Creá tu turnero</CtaLink>
            <CtaLink
              href="#como-funciona"
              variant="secondary"
              icon={<Sparkle className="h-4 w-4 text-accent" />}
            >
              Ver cómo funciona
            </CtaLink>
          </div>
        </Reveal>

        {/* Big glowing demo button — opens the live demo turnero */}
        <Reveal
          delay={320}
          className="relative mt-16 flex flex-col items-center sm:mt-20"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-16 opacity-80"
            style={{
              background:
                "radial-gradient(45% 45% at 50% 45%, rgba(201,200,207,0.14) 0%, transparent 72%)",
            }}
          />
          <a
            href="/demo"
            className="demo-pulse pressable group relative inline-flex items-center gap-3 rounded-full bg-ink px-8 py-5 text-base font-semibold text-bg sm:px-10 sm:text-lg"
          >
            <Eye className="h-5 w-5" />
            Ver demo en vivo
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-bg text-ink transition-transform duration-300 ease-[var(--ease-out)] group-hover:translate-x-1">
              <ArrowRight className="h-4 w-4" />
            </span>
          </a>
          <p className="relative mt-4 text-xs text-faint">
            Un turnero real, en vivo · Activás el tuyo en minutos
          </p>
        </Reveal>
      </div>
    </section>
  );
}

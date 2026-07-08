import { Reveal } from "@/components/Reveal";
import { price } from "@/lib/format";
import {
  ArrowRight,
  Calendar,
  Check,
  Lock,
  Scissors,
  Sparkle,
  VideoIcon,
} from "@/components/icons";
import { CtaLink } from "./ui";

/**
 * Marketing hero. Cinematic typographic statement over a centered column, with
 * a fully hand-built (pure markup) product mock below — a browser frame showing
 * a sample barber turnero at turneros.net/tunombre. No real photos are needed:
 * the mock is the hero image.
 */
export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden px-5 pb-20 pt-28 sm:pt-36 sm:pb-28">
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

        <Reveal delay={300}>
          <p className="mt-5 text-xs text-faint">
            Activás tu cuenta en minutos · Sin tarjeta
          </p>
        </Reveal>
      </div>

      {/* Product mock */}
      <Reveal delay={200} className="relative mx-auto mt-16 w-full max-w-md sm:mt-20">
        <div
          aria-hidden
          className="pointer-events-none absolute -inset-x-10 -top-10 bottom-0 opacity-80"
          style={{
            background:
              "radial-gradient(50% 45% at 50% 40%, rgba(201,200,207,0.14) 0%, transparent 72%)",
          }}
        />
        <BrowserMock />
      </Reveal>
    </section>
  );
}

/* ── The fake barber turnero, framed in a browser chrome ──────────────────── */
function BrowserMock() {
  const services = [
    { name: "Corte", price: 8000 },
    { name: "Corte + barba", price: 12000 },
  ];
  const times = ["09:00", "10:30", "12:00", "15:00", "16:30", "18:00"];
  const activeTime = "16:30";

  return (
    <div className="relative rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-2 shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)]">
      <div className="overflow-hidden rounded-[1.25rem] border border-white/[0.07] bg-surface/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
        {/* Browser bar */}
        <div className="flex items-center gap-3 border-b border-white/[0.06] px-3.5 py-2.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-white/12" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/12" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/12" />
          </div>
          <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-full border border-white/[0.06] bg-black/40 px-3 py-1.5">
            <Lock className="h-3 w-3 shrink-0 text-faint" />
            <span className="truncate text-[0.7rem] text-muted">
              turneros.net/<span className="text-ink">tunombre</span>
            </span>
          </div>
        </div>

        {/* Page body */}
        <div className="px-4 pb-5 pt-4">
          {/* Barber identity */}
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-accent">
              <Scissors className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">
                Barbería Central
              </p>
              <p className="eyebrow text-faint">Córdoba · Barbería</p>
            </div>
          </div>

          {/* Gallery strip — represents fotos & videos */}
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="relative aspect-[4/5] overflow-hidden rounded-lg border border-white/[0.06]"
                style={{
                  background:
                    i === 1
                      ? "linear-gradient(150deg,#26262b,#101012)"
                      : "linear-gradient(150deg,#1a1a1d,#0b0b0c)",
                }}
              >
                {i === 1 && (
                  <span className="absolute inset-0 flex items-center justify-center text-ink/70">
                    <VideoIcon className="h-4 w-4" />
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* Booking card */}
          <div className="mt-4 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3.5">
            <p className="eyebrow text-faint">Reservá tu turno</p>

            <div className="mt-3 flex flex-col gap-2">
              {services.map((s, i) => (
                <div
                  key={s.name}
                  className={
                    "flex items-center justify-between rounded-xl border px-3 py-2.5 " +
                    (i === 0
                      ? "border-white/25 bg-white/[0.05]"
                      : "border-white/[0.06] bg-transparent")
                  }
                >
                  <span className="text-sm font-medium text-ink">{s.name}</span>
                  <span className="display text-base text-ink">{price(s.price)}</span>
                </div>
              ))}
            </div>

            {/* Times */}
            <div className="mt-3 grid grid-cols-3 gap-2">
              {times.map((t) => (
                <span
                  key={t}
                  className={
                    "flex h-9 items-center justify-center rounded-lg border text-xs font-semibold " +
                    (t === activeTime
                      ? "border-accent bg-accent text-bg"
                      : "border-white/[0.08] bg-white/[0.02] text-ink")
                  }
                >
                  {t}
                </span>
              ))}
            </div>

            {/* Confirm */}
            <div className="mt-3 flex h-11 items-center justify-center gap-2 rounded-full bg-ink text-sm font-semibold text-bg">
              Reservar turno
              <ArrowRight className="h-4 w-4" />
            </div>
          </div>
        </div>
      </div>

      {/* Floating confirmation toast */}
      <div
        className="pop-in absolute -bottom-4 -right-2 flex items-center gap-2.5 rounded-2xl border border-white/10 bg-black/80 px-3.5 py-2.5 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] backdrop-blur-md sm:-right-6"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-bg">
          <Check className="h-4 w-4" strokeWidth={2.2} />
        </span>
        <div className="pr-1">
          <p className="text-xs font-semibold text-ink">Turno confirmado</p>
          <p className="flex items-center gap-1 text-[0.65rem] text-muted">
            <Calendar className="h-3 w-3 text-accent" />
            Hoy · 16:30 hs
          </p>
        </div>
      </div>
    </div>
  );
}

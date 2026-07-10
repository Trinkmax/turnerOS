import { Reveal } from "@/components/Reveal";
import { PLATFORM, platformWa, paymentWaText } from "@/lib/platform";
import { price } from "@/lib/format";
import { Check, WhatsApp } from "@/components/icons";
import { CtaLink, Eyebrow } from "./ui";

const BENEFITS = [
  "Tu turnero con tu marca, fotos y videos",
  "Reservas ilimitadas las 24 horas",
  "Panel de turnos en vivo desde el celular",
  "Tu link propio turneros.net/tunombre",
  "Horarios y servicios que definís vos",
  "Soporte por WhatsApp",
];

export function Pricing() {
  return (
    <section id="precios" className="relative overflow-hidden px-5 py-20 sm:py-28">
      {/* Ambient glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 h-[60vh] w-[110vw] -translate-x-1/2 -translate-y-1/2 opacity-60"
        style={{
          background:
            "radial-gradient(45% 45% at 50% 50%, rgba(201,200,207,0.10) 0%, transparent 70%)",
        }}
      />

      <div className="relative mx-auto max-w-xl">
        <Reveal className="text-center">
          <Eyebrow>Precio</Eyebrow>
          <h2 className="display mt-3 text-4xl text-ink sm:text-5xl">
            Un plan. Todo incluido.
          </h2>
          <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-muted">
            Sin comisiones por turno ni sorpresas. Un precio fijo por mes y tu
            barbería online.
          </p>
        </Reveal>

        <Reveal delay={120} className="mt-10">
          <div className="rounded-[2rem] border border-white/10 bg-white/[0.03] p-2 shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)]">
            <div className="rounded-[1.5rem] border border-white/[0.06] bg-surface/80 p-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] sm:p-9">
              <div className="flex items-baseline gap-2">
                <span className="display text-5xl text-ink sm:text-6xl">
                  {price(PLATFORM.priceARS)}
                </span>
                <span className="text-lg text-muted">/mes</span>
              </div>
              <p className="mt-2 text-sm text-faint">
                Plan único · Cancelás cuando quieras
              </p>

              <ul className="mt-7 flex flex-col gap-3.5">
                {BENEFITS.map((b) => (
                  <li key={b} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-accent">
                      <Check className="h-3.5 w-3.5" strokeWidth={2} />
                    </span>
                    <span className="text-sm text-ink/90">{b}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex flex-col gap-3">
                <CtaLink href="/signup" className="w-full">
                  Empezá ahora
                </CtaLink>
                <a
                  href={platformWa(paymentWaText())}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pressable inline-flex w-full items-center justify-center gap-2.5 rounded-full border border-white/10 bg-white/[0.02] py-3.5 text-sm font-medium text-ink hover:bg-white/[0.05]"
                >
                  <WhatsApp className="h-4 w-4 text-accent" />
                  Consultar por WhatsApp
                </a>
              </div>

              <p className="mt-5 text-center text-xs leading-relaxed text-faint">
                Sin tarjeta. Activás tu cuenta enviando el comprobante por
                WhatsApp a{" "}
                <span className="text-muted">{PLATFORM.alias}</span>.
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

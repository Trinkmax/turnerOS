import { Reveal } from "@/components/Reveal";
import { User, Palette, Link as LinkIcon } from "@/components/icons";
import { Eyebrow } from "./ui";

const STEPS = [
  {
    n: "01",
    icon: User,
    title: "Creás tu cuenta",
    body: "Registrate en un minuto con tu email y elegí el nombre de tu turnero. Sin instalar nada.",
  },
  {
    n: "02",
    icon: Palette,
    title: "Cargás tu marca y tus horarios",
    body: "Subís tu logo, fotos y videos, definís tus servicios con precios y tus horarios de atención por día.",
  },
  {
    n: "03",
    icon: LinkIcon,
    title: "Compartís tu link y recibís turnos",
    body: "Pasás tu link turneros.net/tunombre por Instagram y WhatsApp. Tus clientes reservan solos, 24/7.",
  },
];

export function HowItWorks() {
  return (
    <section id="como-funciona" className="relative px-5 py-20 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <Reveal className="max-w-2xl">
          <Eyebrow>Cómo funciona</Eyebrow>
          <h2 className="display mt-3 text-4xl text-ink sm:text-5xl">
            De cero a recibir turnos en 3 pasos
          </h2>
        </Reveal>

        <div className="relative mt-12 grid gap-4 lg:grid-cols-3">
          {/* Connecting line on desktop */}
          <div
            aria-hidden
            className="pointer-events-none absolute left-0 right-0 top-[3.25rem] hidden h-px bg-gradient-to-r from-transparent via-white/10 to-transparent lg:block"
          />
          {STEPS.map((s, i) => (
            <Reveal key={s.n} delay={i * 110} className="relative">
              <div className="relative h-full rounded-[1.5rem] border border-white/[0.07] bg-gradient-to-b from-white/[0.03] to-transparent p-6 sm:p-7">
                <div className="flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.08] bg-bg text-accent">
                    <s.icon className="h-6 w-6" />
                  </span>
                  <span className="display text-4xl text-white/10">{s.n}</span>
                </div>
                <h3 className="mt-6 text-xl font-semibold text-ink">{s.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted">{s.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

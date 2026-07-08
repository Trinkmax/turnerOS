import type { ComponentType, SVGProps } from "react";
import { Reveal } from "@/components/Reveal";
import {
  Calendar,
  Clock,
  Eye,
  Link as LinkIcon,
  Palette,
  WhatsApp,
} from "@/components/icons";
import { Eyebrow } from "./ui";

type Feature = {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  body: string;
};

const FEATURES: Feature[] = [
  {
    icon: Palette,
    title: "Tu marca",
    body: "Tu logo sin fondo, tus fotos y videos. Tu barbería, no una plantilla genérica.",
  },
  {
    icon: Calendar,
    title: "Reservas 24/7",
    body: "Tus clientes eligen día y hora y reservan solos, a cualquier hora, sin llamados.",
  },
  {
    icon: Eye,
    title: "Panel en vivo",
    body: "Mirá tus turnos del día en tiempo real desde el celular, estés donde estés.",
  },
  {
    icon: LinkIcon,
    title: "Tu link propio",
    body: "turneros.net/tunombre para compartir en Instagram, WhatsApp y tu perfil.",
  },
  {
    icon: Clock,
    title: "Horarios flexibles",
    body: "Definís apertura y cierre por día. Vos manejás tu agenda y tus descansos.",
  },
  {
    icon: WhatsApp,
    title: "WhatsApp integrado",
    body: "Cada turno llega listo para confirmar por WhatsApp, con todos los datos.",
  },
];

export function Features() {
  return (
    <section id="funciones" className="relative px-5 py-20 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <Reveal className="max-w-2xl">
          <Eyebrow>Todo lo que necesitás</Eyebrow>
          <h2 className="display mt-3 text-4xl text-ink sm:text-5xl">
            Una herramienta que trabaja por vos
          </h2>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-muted">
            Dejá de coordinar turnos por mensaje. turnerOS te da un sistema
            completo, con la cara de tu barbería.
          </p>
        </Reveal>

        <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={(i % 3) * 90}>
              <div className="group h-full rounded-[1.5rem] border border-white/[0.07] bg-white/[0.02] p-6 transition-colors duration-300 hover:border-white/15 hover:bg-white/[0.04]">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.03] text-accent transition-colors duration-300 group-hover:border-white/15">
                  <f.icon className="h-6 w-6" />
                </span>
                <h3 className="mt-5 text-lg font-semibold text-ink">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{f.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

import { mapsEmbed, mapsHref, waHref } from "@/lib/format";
import { generateDaySlots } from "@/lib/slots";
import { WEEKDAY_SHORT, type Hours } from "@/lib/types";
import { Reveal } from "@/components/Reveal";
import { ArrowUpRight, Clock, Instagram, MapPin, WhatsApp } from "@/components/icons";

export type InfoTenant = {
  studio_name: string;
  barber_name: string;
  bio: string;
  address_line: string;
  city: string;
  maps_query: string;
  whatsapp: string;
  instagram: string;
  hours: Hours;
};

// Monday-first order (weekday numbers 0=Dom … 6=Sáb).
const MON_FIRST = [1, 2, 3, 4, 5, 6, 0];

function rangeSig(hours: Hours, d: number): string {
  const day = hours[String(d)];
  if (!day) return "";
  return day.ranges.map((r) => `${r.from}–${r.to}`).join(" y ");
}

/** Agrupa días consecutivos con el mismo horario: "Lun a Vie · 09:00–13:00 y 16:00–20:00". */
function hoursLines(hours: Hours): { days: string; ranges: string }[] {
  const openSet = new Set(
    MON_FIRST.filter((d) => generateDaySlots(hours[String(d)]).length > 0),
  );
  const lines: { days: string; ranges: string }[] = [];
  let run: number[] = [];
  let runSig = "";

  const flush = () => {
    if (!run.length) return;
    const first = WEEKDAY_SHORT[run[0]];
    const last = WEEKDAY_SHORT[run[run.length - 1]];
    lines.push({
      days: run.length === 1 ? first : `${first} a ${last}`,
      ranges: runSig,
    });
    run = [];
  };

  for (const d of MON_FIRST) {
    if (openSet.has(d)) {
      const sig = rangeSig(hours, d);
      if (run.length && sig === runSig) {
        run.push(d);
      } else {
        flush();
        run = [d];
        runSig = sig;
      }
    } else {
      flush();
    }
  }
  flush();
  return lines;
}

export function InfoSection({ tenant }: { tenant: InfoTenant }) {
  const lines = hoursLines(tenant.hours);
  const hasMap = !!tenant.maps_query;
  const where = [tenant.address_line, tenant.city].filter(Boolean).join(", ");

  return (
    <section id="ubicacion" className="relative py-20 sm:py-28">
      <div className="mx-auto grid max-w-6xl gap-8 px-6 lg:grid-cols-2 lg:items-stretch">
        {/* Info column */}
        <Reveal className="flex flex-col">
          <span className="eyebrow text-accent">Dónde encontrarme</span>
          <h2 className="display mt-3 text-4xl text-ink sm:text-5xl">
            Pasá por
            <br />
            el estudio
          </h2>

          {tenant.bio && (
            <p className="mt-6 max-w-sm text-sm leading-relaxed text-muted">
              {tenant.bio}
            </p>
          )}

          {where &&
            (hasMap ? (
              <a
                href={mapsHref(tenant.maps_query)}
                target="_blank"
                rel="noopener noreferrer"
                className="pressable group mt-8 flex items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 hover:border-white/20"
              >
                <div className="flex items-center gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-accent">
                    <MapPin className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">{tenant.address_line}</p>
                    <p className="text-sm text-muted">
                      {[tenant.studio_name, tenant.city].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="h-5 w-5 shrink-0 text-faint transition-all duration-300 ease-[var(--ease-out)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" />
              </a>
            ) : (
              <div className="mt-8 flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-accent">
                  <MapPin className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-semibold text-ink">{tenant.address_line}</p>
                  <p className="text-sm text-muted">
                    {[tenant.studio_name, tenant.city].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </div>
            ))}

          <div className="mt-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
            <div className="flex items-center gap-2 text-sm font-medium text-ink">
              <Clock className="h-4 w-4 text-accent" />
              Horarios
            </div>
            {lines.length > 0 ? (
              <div className="mt-4 flex flex-col gap-2.5">
                {lines.map((l, i) => (
                  <div
                    key={i}
                    className="flex items-baseline justify-between gap-4 border-b border-white/[0.05] pb-2.5 last:border-0 last:pb-0"
                  >
                    <span className="shrink-0 text-sm font-medium text-ink">
                      {l.days}
                    </span>
                    <span className="text-right text-sm text-muted">{l.ranges}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted">
                Consultá los horarios por WhatsApp.
              </p>
            )}
          </div>

          {tenant.whatsapp && (
            <a
              href={waHref(
                tenant.whatsapp,
                `Hola ${tenant.barber_name}! Quería consultar un turno.`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="pressable group mt-4 inline-flex items-center justify-center gap-2.5 rounded-full border border-white/10 bg-white/[0.03] py-4 text-base font-medium text-ink hover:bg-white/[0.06]"
            >
              <WhatsApp className="h-5 w-5 text-accent" />
              Escribime por WhatsApp
            </a>
          )}

          {tenant.instagram && (
            <a
              href={`https://instagram.com/${tenant.instagram.replace(/^@/, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center justify-center gap-2 text-sm text-muted transition-colors hover:text-ink"
            >
              <Instagram className="h-4 w-4 text-accent" />@
              {tenant.instagram.replace(/^@/, "")}
            </a>
          )}
        </Reveal>

        {/* Map column */}
        {hasMap && (
          <Reveal delay={100} className="min-h-[22rem] lg:min-h-full">
            <div className="relative h-full overflow-hidden rounded-[1.75rem] border border-white/10 bg-surface p-2">
              <iframe
                title={`Mapa de ${tenant.studio_name}`}
                src={mapsEmbed(tenant.maps_query)}
                className="h-full min-h-[20rem] w-full rounded-[1.35rem]"
                style={{ filter: "invert(0.92) hue-rotate(180deg) saturate(0.8)" }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
              <div className="pointer-events-none absolute inset-2 rounded-[1.35rem] ring-1 ring-inset ring-white/10" />
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
}

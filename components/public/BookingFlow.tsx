"use client";

import { useEffect, useRef, useState } from "react";
import { createBooking, getAvailability } from "@/app/[slug]/actions";
import { cn } from "@/lib/cn";
import {
  addDaysISO,
  longDate,
  mapsHref,
  mediumDate,
  nowHHMM,
  prettyTime,
  price,
  relativeDayLabel,
  todayISO,
  waHref,
  weekdayOf,
} from "@/lib/format";
import { groupSlots, openWeekdays } from "@/lib/slots";
import type { Availability, Hours, Service } from "@/lib/types";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  Info,
  MapPin,
  Scissors,
  Spinner,
  User,
  WhatsApp,
  X,
} from "@/components/icons";

export type BookingTenant = {
  timezone: string;
  whatsapp: string;
  studio_name: string;
  barber_name: string;
  address_line: string;
  city: string;
  maps_query: string;
  hours: Hours;
  booking_window_days: number;
};

const ERRORS: Record<string, string> = {
  invalid_name: "Ingresá tu nombre.",
  invalid_phone: "Revisá tu número de teléfono.",
  taken: "Ese turno se acaba de ocupar. Elegí otro horario.",
  past_time: "Ese horario ya pasó. Elegí otro.",
  past_date: "Esa fecha ya pasó.",
  closed: "Ese día el estudio está cerrado.",
  invalid_time: "Ese horario no está disponible.",
  invalid_service: "Elegí un servicio válido.",
  server_error: "Hubo un problema. Probá de nuevo en un momento.",
};

/** Offset (min) que hay que sumar a la hora de pared en `tz` para obtener UTC. */
function tzOffsetMin(tz: string, atUTC: number): number {
  const p = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(atUTC));
  const m: Record<string, string> = {};
  for (const part of p) m[part.type] = part.value;
  const asUTC = Date.UTC(
    +m.year,
    +m.month - 1,
    +m.day,
    +m.hour,
    +m.minute,
    +m.second,
  );
  return (asUTC - atUTC) / 60000;
}

/** Instante UTC (ms) de una hora de pared en la timezone del estudio. */
function wallToUTC(tz: string, iso: string, time: string): number {
  const [y, mo, d] = iso.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  const off = tzOffsetMin(tz, guess);
  return guess - off * 60000;
}

function gcalHref(t: BookingTenant, dateISO: string, time: string, service: Service | null) {
  const dur = service?.duration_min ?? 40;
  const startUTC = wallToUTC(t.timezone, dateISO, time);
  const endUTC = startUTC + dur * 60_000;
  const fmt = (ms: number) =>
    new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const text = `Turno — ${t.studio_name}`;
  const details = `Turno con ${t.barber_name}${service ? ` · ${service.name}` : ""}`;
  const loc = [t.address_line, t.city].filter(Boolean).join(", ");
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
    text,
  )}&dates=${fmt(startUTC)}/${fmt(endUTC)}&details=${encodeURIComponent(
    details,
  )}&location=${encodeURIComponent(loc)}`;
}

/* ── Anclaje de scroll ────────────────────────────────────────────────────────
   El wizard cambia de alto en cada paso (el calendario mide ~3× el formulario)
   y la posición de scroll no se entera: se termina mirando el aire de abajo o
   la tarjeta cortada por arriba. Estas dos funciones la devuelven a su lugar. */

/** Alto del header flotante (pill fijo) + aire. */
const ANCHOR_OFFSET = 96;

function scrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "auto"
    : "smooth";
}

/** Lleva el borde superior de `el` a ANCHOR_OFFSET px del tope de la pantalla.
 *
 *  A mano con `scrollTo` y NO con `scrollIntoView`: la tarjeta cuelga de un
 *  bisel con `overflow-hidden`, y `scrollIntoView` intenta scrollear ese
 *  contenedor antes que la página — medido en Chrome, deja el bloque a ~310px
 *  del tope en vez de a 96. Con la geometría a mano el destino es exacto y el
 *  offset del header vive en un solo lugar.
 *
 *  Es idempotente: si ya está en su sitio el destino es el actual y no se mueve
 *  nada, así llamarlo dos veces (skeleton → datos) nunca sacude la pantalla. */
function scrollElementToTop(el: HTMLElement) {
  window.scrollTo({
    top: Math.max(0, window.scrollY + el.getBoundingClientRect().top - ANCHOR_OFFSET),
    behavior: scrollBehavior(),
  });
}

/** Reencuadra `el` bajo el header, salvo que ya se vea entero y bien ubicado:
 *  un scroll gratuito molesta más que uno faltante. */
function anchorTop(el: HTMLElement | null, force = false) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  const fits = r.top >= ANCHOR_OFFSET - 8 && r.bottom <= window.innerHeight - 8;
  if (!force && fits) return;
  scrollElementToTop(el);
}

/** Sube `el` al tope del área útil, siempre. */
function anchorSection(el: HTMLElement | null) {
  if (el) scrollElementToTop(el);
}

type Step = 0 | 1 | 2 | 3;

export function BookingFlow({
  slug,
  services,
  tenant,
}: {
  slug: string;
  services: Service[];
  tenant: BookingTenant;
}) {
  const [step, setStep] = useState<Step>(0);
  const [dir, setDir] = useState(1);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const mounted = useRef(false);

  const [service, setService] = useState<Service | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const [avail, setAvail] = useState<Availability | null>(null);
  const [loadingAvail, setLoadingAvail] = useState(false);
  const availCache = useRef<Map<string, Availability>>(new Map());

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<Service | null>(null);

  const hasServices = services.length > 0;

  // Cada cambio de paso reencuadra la tarjeta bajo el header. En el paso final
  // se fuerza: la confirmación tiene que verse entera siempre, venga de donde
  // venga el scroll. El rAF espera a que el paso nuevo termine de maquetarse.
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    const id = requestAnimationFrame(() => anchorTop(cardRef.current, step === 3));
    return () => cancelAnimationFrame(id);
  }, [step]);

  const go = (next: Step) => {
    setDir(next > step ? 1 : -1);
    setError(null);
    setStep(next);
  };

  async function loadAvailability(d: string) {
    if (availCache.current.has(d)) {
      setAvail(availCache.current.get(d)!);
      return;
    }
    setLoadingAvail(true);
    setAvail(null);
    const a = await getAvailability(slug, d);
    availCache.current.set(d, a);
    setAvail(a);
    setLoadingAvail(false);
  }

  function pickService(s: Service | null) {
    setService(s);
    setTimeout(() => go(1), 140);
  }

  function pickDate(d: string) {
    setDate(d);
    setTime(null);
    loadAvailability(d);
  }

  function pickTime(t: string) {
    setTime(t);
    setTimeout(() => go(2), 140);
  }

  async function submit() {
    if (!date || !time) return;
    setError(null);
    if (name.trim().length < 2) return setError("invalid_name");
    if (phone.replace(/\D/g, "").length < 8) return setError("invalid_phone");

    setSubmitting(true);
    const res = await createBooking(slug, {
      name,
      phone,
      serviceId: service?.id ?? null,
      date,
      time,
    });
    setSubmitting(false);

    if (res.ok) {
      availCache.current.delete(date);
      go(3);
    } else {
      setError(res.error);
      if (["taken", "past_time", "past_date", "closed"].includes(res.error)) {
        availCache.current.delete(date);
        await loadAvailability(date);
        setTime(null);
        go(1);
      }
    }
  }

  function reset() {
    setService(null);
    setDate(null);
    setTime(null);
    setName("");
    setPhone("");
    setError(null);
    go(0);
  }

  const stepTitles = [
    hasServices ? "Elegí el servicio" : "Empecemos",
    "Día y horario",
    "Tus datos",
  ];

  return (
    <div ref={cardRef} className="relative">
      {/* Double-bezel shell */}
      <div className="rounded-[2rem] border border-white/10 bg-white/[0.03] p-2 shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)]">
        <div className="relative overflow-hidden rounded-[1.5rem] border border-white/[0.06] bg-surface/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
          {/* Header: progress + summary */}
          {step < 3 && (
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-4">
              <div className="flex items-center gap-3">
                {step > 0 ? (
                  <button
                    onClick={() => go((step - 1) as Step)}
                    className="pressable -ml-1 flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-muted hover:text-ink"
                    aria-label="Volver"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-accent">
                    <Scissors className="h-4 w-4" />
                  </span>
                )}
                <div>
                  <p className="text-[0.65rem] uppercase tracking-[0.2em] text-faint">
                    Paso {step + 1} de 3
                  </p>
                  <p className="text-sm font-semibold text-ink">{stepTitles[step]}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className={cn(
                      "h-1.5 rounded-full transition-all duration-300 ease-[var(--ease-out)]",
                      i === step ? "w-6 bg-accent" : "w-1.5 bg-white/15",
                      i < step && "bg-white/40",
                    )}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Selection chips */}
          {step > 0 && step < 3 && (service || date || time) && (
            <div className="no-scrollbar flex gap-2 overflow-x-auto px-5 pt-4">
              {service && (
                <Chip onClick={() => go(0)} icon={<Scissors className="h-3 w-3" />}>
                  {service.name}
                </Chip>
              )}
              {date && (
                <Chip onClick={() => go(1)} icon={<Calendar className="h-3 w-3" />}>
                  {relativeDayLabel(date, tenant.timezone)}
                </Chip>
              )}
              {time && step > 1 && (
                <Chip onClick={() => go(1)} icon={<Clock className="h-3 w-3" />}>
                  {prettyTime(time)} hs
                </Chip>
              )}
            </div>
          )}

          {/* Step body — changing the key remounts the node and replays a CSS
              enter animation (robust vs framer-motion mode="wait" freezes). */}
          <div className="px-5 pb-6 pt-5">
            <div key={step} data-dir={dir} className="booking-step">
              {step === 0 && (
                <ServiceStep
                  services={services}
                  selected={service}
                  onPick={pickService}
                  onDetail={setDetail}
                />
              )}
              {step === 1 && (
                <DateTimeStep
                  tenant={tenant}
                  date={date}
                  time={time}
                  avail={avail}
                  loading={loadingAvail}
                  onPickDate={pickDate}
                  onPickTime={pickTime}
                />
              )}
              {step === 2 && (
                <DetailsStep
                  service={service}
                  date={date!}
                  time={time!}
                  name={name}
                  phone={phone}
                  setName={setName}
                  setPhone={setPhone}
                  error={error ? ERRORS[error] : null}
                  submitting={submitting}
                  onSubmit={submit}
                />
              )}
              {step === 3 && (
                <SuccessStep
                  tenant={tenant}
                  service={service}
                  date={date!}
                  time={time!}
                  name={name}
                  onReset={reset}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {error && step === 1 && (
        <p className="mt-3 text-center text-sm text-ink">{ERRORS[error]}</p>
      )}

      {detail && (
        <ServiceDetailSheet
          service={detail}
          onClose={() => setDetail(null)}
          onChoose={() => {
            const chosen = detail;
            setDetail(null);
            pickService(chosen);
          }}
        />
      )}
    </div>
  );
}

/* ── Hoja de detalle del servicio ─────────────────────────────────────────────
   Se monta acá y NO dentro de `.booking-step`: ese nodo anima con `filter`, y
   un filtro en un ancestro convierte cualquier `position: fixed` en relativo a
   ese nodo. Desde este nivel la hoja se ancla al viewport, como corresponde.

   Es una hoja y no un acordeón inline porque la lista de servicios tiene que
   seguir siendo escaneable: el que ya sabe qué quiere elige de una, y el que
   necesita leer entra, lee cómodo y sale eligiendo — sin que el texto largo le
   empuje el resto de la pantalla ni le mueva el piso a medio flujo. */
function ServiceDetailSheet({
  service,
  onClose,
  onChoose,
}: {
  service: Service;
  onClose: () => void;
  onChoose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);

    // Congelamos el fondo: si la página se mueve detrás de la hoja, al cerrarla
    // el usuario reaparece en otro punto del flujo. Compensamos el ancho de la
    // barra de scroll para que el contenido no pegue un salto lateral.
    const html = document.documentElement;
    const body = document.body;
    const gap = window.innerWidth - html.clientWidth;
    const prev = {
      html: html.style.overflow,
      body: body.style.overflow,
      pad: body.style.paddingRight,
    };
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    if (gap > 0) body.style.paddingRight = `${gap}px`;

    closeRef.current?.focus();

    return () => {
      document.removeEventListener("keydown", onKey);
      html.style.overflow = prev.html;
      body.style.overflow = prev.body;
      body.style.paddingRight = prev.pad;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-detail-title"
    >
      <button
        type="button"
        aria-label="Cerrar"
        onClick={onClose}
        className="sheet-scrim absolute inset-0 h-full w-full cursor-default bg-black/75 backdrop-blur-sm"
      />

      <div className="sheet-panel relative flex max-h-[88svh] w-full max-w-lg flex-col overflow-hidden rounded-t-[1.75rem] border border-white/10 bg-surface shadow-[0_-30px_90px_-20px_rgba(0,0,0,0.95)] sm:max-h-[82svh] sm:rounded-[1.75rem]">
        <span className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-white/15 sm:hidden" />

        <div className="flex shrink-0 items-start justify-between gap-3 px-6 pb-4 pt-4">
          <div className="min-w-0">
            <p className="eyebrow text-accent">El servicio</p>
            <h4 id="service-detail-title" className="display mt-2 text-2xl text-ink">
              {service.name}
            </h4>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="pressable -mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 text-muted hover:border-white/25 hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 px-6">
          {service.price_ars != null && (
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 font-display text-sm text-ink">
              {price(service.price_ars)}
            </span>
          )}
          <span className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-muted">
            <Clock className="h-3.5 w-3.5 text-accent" />
            {service.duration_min} min
          </span>
        </div>

        {/* Lo único que scrollea. `whitespace-pre-line` respeta los saltos de
            línea que escribió el barbero, así puede armar su texto por partes. */}
        <div className="mt-5 min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-5">
          {service.description && (
            <p className="text-sm font-medium leading-relaxed text-ink">
              {service.description}
            </p>
          )}
          <p className="mt-3 whitespace-pre-line text-sm leading-[1.75] text-muted">
            {service.description_long}
          </p>
        </div>

        <div className="relative shrink-0 border-t border-white/[0.06] bg-surface px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
          {/* Degradé sobre el final del texto: avisa que hay más para leer en vez
              de cortar la última línea a filo del borde. */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-full h-12 bg-gradient-to-t from-surface to-transparent"
          />
          <button
            type="button"
            onClick={onChoose}
            className="pressable group inline-flex h-14 w-full items-center justify-center gap-3 rounded-full bg-ink pl-6 pr-3 text-base font-semibold text-bg"
          >
            Elegir este servicio
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-bg text-ink transition-transform duration-300 ease-[var(--ease-out)] group-hover:translate-x-1">
              <ArrowRight className="h-4 w-4" />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Chip ─────────────────────────────────────────────────────────────────── */
function Chip({
  children,
  icon,
  onClick,
}: {
  children: React.ReactNode;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="pressable flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-ink/90 hover:border-white/20"
    >
      <span className="text-accent">{icon}</span>
      {children}
    </button>
  );
}

/* ── Step 1 · Service ─────────────────────────────────────────────────────── */
function ServiceStep({
  services,
  selected,
  onPick,
  onDetail,
}: {
  services: Service[];
  selected: Service | null;
  onPick: (s: Service | null) => void;
  onDetail: (s: Service) => void;
}) {
  if (services.length === 0) {
    return (
      <div className="flex flex-col gap-4 py-2 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-accent">
          <Scissors className="h-5 w-5" />
        </span>
        <p className="text-sm text-muted">
          Reservá tu lugar y definís el servicio cuando llegues al local.
        </p>
        <button
          onClick={() => onPick(null)}
          className="pressable group mx-auto inline-flex h-12 items-center justify-center gap-3 rounded-full bg-ink pl-6 pr-3 text-sm font-semibold text-bg"
        >
          Elegir día y horario
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-bg text-ink transition-transform duration-300 ease-[var(--ease-out)] group-hover:translate-x-1">
            <ArrowRight className="h-4 w-4" />
          </span>
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-2.5">
        {services.map((s) => {
          const active = selected?.id === s.id;
          const hasDetail = Boolean(s.description_long?.trim());
          return (
            <div
              key={s.id}
              className={cn(
                "overflow-hidden rounded-2xl border transition-colors duration-200",
                active
                  ? "border-white/40 bg-white/[0.06]"
                  : "border-white/[0.07] bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]",
              )}
            >
              <button
                onClick={() => onPick(s)}
                className="pressable group flex w-full items-center justify-between gap-3 p-4 text-left"
              >
                <div className="min-w-0">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="truncate font-semibold text-ink">{s.name}</span>
                    {s.duration_min ? (
                      <span className="flex shrink-0 items-center gap-1 text-[0.7rem] text-faint">
                        <Clock className="h-3 w-3" />
                        {s.duration_min}′
                      </span>
                    ) : null}
                  </div>
                  {s.description && (
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted">
                      {s.description}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  {s.price_ars != null && (
                    <span className="font-display text-lg font-normal text-ink">
                      {price(s.price_ars)}
                    </span>
                  )}
                  <span
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-full transition-all duration-300 ease-[var(--ease-out)]",
                      active
                        ? "bg-accent text-bg"
                        : "bg-white/[0.06] text-muted group-hover:translate-x-0.5 group-hover:text-ink",
                    )}
                  >
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </button>

              {/* Los servicios que necesitan explicarse abren su detalle en una
                  hoja aparte: la lista se mantiene escaneable y el que ya sabe
                  lo que quiere elige de una, sin leer un ladrillo de texto. */}
              {hasDetail && (
                <button
                  onClick={() => onDetail(s)}
                  className="flex w-full items-center gap-1.5 border-t border-white/[0.06] px-4 py-2.5 text-left text-[0.7rem] font-medium text-muted transition-colors duration-200 hover:bg-white/[0.04] hover:text-ink"
                >
                  <Info className="h-3.5 w-3.5 shrink-0 text-accent" />
                  Ver detalle del servicio
                  <ChevronRight className="ml-auto h-3.5 w-3.5 shrink-0 text-faint" />
                </button>
              )}
            </div>
          );
        })}

        <button
          onClick={() => onPick(null)}
          className="pressable mt-1 rounded-2xl border border-dashed border-white/10 py-3 text-center text-xs font-medium text-muted hover:border-white/20 hover:text-ink"
        >
          Prefiero decidir en el local →
        </button>
      </div>
    </>
  );
}

/* ── Month calendar ───────────────────────────────────────────────────────── */
const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];
const pad2 = (n: number) => String(n).padStart(2, "0");

function MonthCalendar({
  tenant,
  selected,
  onPick,
}: {
  tenant: BookingTenant;
  selected: string | null;
  onPick: (iso: string) => void;
}) {
  const today = todayISO(tenant.timezone);
  const maxISO = addDaysISO(today, Math.max(tenant.booking_window_days, 0));
  const openDays = openWeekdays(tenant.hours);
  const [anchor, setAnchor] = useState(today.slice(0, 7)); // "YYYY-MM"

  const [ay, am] = anchor.split("-").map(Number); // year, month (1-12)
  const firstISO = `${anchor}-01`;
  const firstWd = (weekdayOf(firstISO) + 6) % 7; // Monday-first offset
  const daysInMonth = new Date(Date.UTC(ay, am, 0)).getUTCDate();

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstWd; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const canPrev = anchor > today.slice(0, 7);
  const nextFirst = new Date(Date.UTC(ay, am, 1)).toISOString().slice(0, 10);
  const canNext = nextFirst <= maxISO;

  const shift = (delta: number) =>
    setAnchor(new Date(Date.UTC(ay, am - 1 + delta, 1)).toISOString().slice(0, 7));

  const rawLabel = new Intl.DateTimeFormat("es-AR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(ay, am - 1, 1)));
  const monthLabel = rawLabel.charAt(0).toUpperCase() + rawLabel.slice(1);

  return (
    <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3">
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          disabled={!canPrev}
          onClick={() => shift(-1)}
          aria-label="Mes anterior"
          className="pressable flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-muted enabled:hover:text-ink disabled:opacity-30"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <span className="text-sm font-semibold text-ink">{monthLabel}</span>
        <button
          type="button"
          disabled={!canNext}
          onClick={() => shift(1)}
          aria-label="Mes siguiente"
          className="pressable flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-muted enabled:hover:text-ink disabled:opacity-30"
        >
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      <div className="mb-1.5 grid grid-cols-7 gap-1">
        {WEEKDAYS.map((w, i) => (
          <span key={i} className="text-center text-[0.65rem] font-medium text-faint">
            {w}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (d === null) return <span key={`b${i}`} />;
          const iso = `${anchor}-${pad2(d)}`;
          const isToday = iso === today;
          const open = openDays.includes(weekdayOf(iso));
          const inRange = iso >= today && iso <= maxISO;
          const disabled = !open || !inRange;
          const active = selected === iso;
          return (
            <button
              key={iso}
              type="button"
              disabled={disabled}
              onClick={() => onPick(iso)}
              className={cn(
                "relative flex aspect-square items-center justify-center rounded-xl text-sm transition-colors duration-200",
                active
                  ? "bg-accent font-semibold text-bg"
                  : disabled
                    ? "cursor-not-allowed text-faint/30"
                    : "pressable text-ink hover:bg-white/[0.07]",
              )}
            >
              {d}
              {isToday && !active && (
                <span className="absolute bottom-1 h-1 w-1 rounded-full bg-accent" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ── Step 2 · Date + Time ─────────────────────────────────────────────────── */
function DateTimeStep({
  tenant,
  date,
  time,
  avail,
  loading,
  onPickDate,
  onPickTime,
}: {
  tenant: BookingTenant;
  date: string | null;
  time: string | null;
  avail: Availability | null;
  loading: boolean;
  onPickDate: (d: string) => void;
  onPickTime: (t: string) => void;
}) {
  const now = nowHHMM(tenant.timezone);
  const today = todayISO(tenant.timezone);
  const groups = avail ? groupSlots(avail.slots) : [];
  const calendarRef = useRef<HTMLDivElement | null>(null);
  const slotsRef = useRef<HTMLDivElement | null>(null);

  // Elegir un día cambia el alto de la tarjeta dos veces (skeleton → horarios).
  // En los dos momentos subimos la grilla al tope: el que acaba de elegir un día
  // quiere ver horarios, no el calendario que ya usó. Como el destino es el
  // mismo, la segunda pasada no mueve nada — no hay sacudón al cargar.
  useEffect(() => {
    if (!date) return;
    const id = requestAnimationFrame(() => anchorSection(slotsRef.current));
    return () => cancelAnimationFrame(id);
  }, [date, loading]);

  return (
    <div className="flex flex-col gap-5">
      {/* Calendar */}
      <div ref={calendarRef}>
        <p className="mb-2.5 text-xs font-medium uppercase tracking-[0.15em] text-faint">
          Elegí el día
        </p>
        <MonthCalendar tenant={tenant} selected={date} onPick={onPickDate} />
      </div>

      {/* Times */}
      <div ref={slotsRef}>
        <div className="mb-2.5 flex items-center justify-between gap-3">
          <p className="text-xs font-medium uppercase tracking-[0.15em] text-faint">
            Elegí el horario
          </p>
          {/* Al subir los horarios el calendario queda fuera de pantalla, así que
              el día elegido viaja con ellos — y es el atajo para volver a él. */}
          {date && (
            <button
              type="button"
              onClick={() => anchorSection(calendarRef.current)}
              className="pressable flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[0.7rem] font-medium text-muted hover:border-white/25 hover:text-ink"
            >
              <Calendar className="h-3 w-3 text-accent" />
              {mediumDate(date)}
            </button>
          )}
        </div>

        {!date ? (
          <p className="rounded-2xl border border-white/[0.06] bg-white/[0.02] py-8 text-center text-sm text-muted">
            Primero elegí un día.
          </p>
        ) : loading ? (
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-white/[0.05]" />
            ))}
          </div>
        ) : avail?.closed || groups.length === 0 ? (
          <p className="rounded-2xl border border-white/[0.06] bg-white/[0.02] py-8 text-center text-sm text-muted">
            No hay horarios disponibles ese día. Probá con otra fecha.
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            {groups.map((group) => (
              <div key={group.label}>
                <p className="mb-2 text-[0.7rem] font-medium text-faint">
                  {group.label}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {group.slots.map((slot) => {
                    const taken = avail?.taken.includes(slot);
                    const past = date === today && slot <= now;
                    const disabled = taken || past;
                    const active = time === slot;
                    return (
                      <button
                        key={slot}
                        disabled={disabled}
                        onClick={() => onPickTime(slot)}
                        className={cn(
                          "pressable relative h-12 rounded-xl border text-sm font-semibold",
                          active
                            ? "border-accent bg-accent text-bg"
                            : disabled
                              ? "cursor-not-allowed border-white/[0.04] bg-transparent text-faint/50 line-through"
                              : "border-white/[0.08] bg-white/[0.03] text-ink hover:border-white/30 hover:bg-white/[0.05]",
                        )}
                      >
                        {prettyTime(slot)}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Step 3 · Details ─────────────────────────────────────────────────────── */
function DetailsStep({
  service,
  date,
  time,
  name,
  phone,
  setName,
  setPhone,
  error,
  submitting,
  onSubmit,
}: {
  service: Service | null;
  date: string;
  time: string;
  name: string;
  phone: string;
  setName: (v: string) => void;
  setPhone: (v: string) => void;
  error: string | null;
  submitting: boolean;
  onSubmit: () => void;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="flex flex-col gap-4"
    >
      {/* Summary */}
      <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4">
        <div className="flex items-center gap-2 text-sm text-ink">
          <Calendar className="h-4 w-4 text-accent" />
          <span className="font-medium">{longDate(date)}</span>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-muted">
          <span className="flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-accent" />
            {prettyTime(time)} hs
          </span>
          {service && (
            <span className="flex items-center gap-1.5">
              <Scissors className="h-4 w-4 text-accent" />
              {service.name}
            </span>
          )}
        </div>
      </div>

      <Field label="Tu nombre" icon={<User className="h-4 w-4" />}>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nombre y apellido"
          autoComplete="name"
          enterKeyHint="next"
          className="w-full bg-transparent text-base text-ink outline-none placeholder:text-faint"
        />
      </Field>

      <Field label="WhatsApp / Teléfono" icon={<WhatsApp className="h-4 w-4" />}>
        <input
          type="tel"
          inputMode="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="351 123 4567"
          autoComplete="tel"
          enterKeyHint="done"
          className="w-full bg-transparent text-base text-ink outline-none placeholder:text-faint"
        />
      </Field>

      {error && <p className="text-sm text-ink">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="pressable group mt-1 inline-flex h-14 items-center justify-center gap-3 rounded-full bg-ink pl-7 pr-3 text-base font-semibold text-bg disabled:opacity-70"
      >
        {submitting ? (
          <>
            <Spinner className="h-5 w-5 animate-spin" />
            Confirmando…
          </>
        ) : (
          <>
            Confirmar turno
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-bg text-ink transition-transform duration-300 ease-[var(--ease-out)] group-hover:translate-x-1">
              <Check className="h-4 w-4" />
            </span>
          </>
        )}
      </button>
      <p className="text-center text-[0.7rem] text-faint">
        Al confirmar, tu turno queda reservado al instante.
      </p>
    </form>
  );
}

function Field({
  label,
  icon,
  children,
}: {
  label: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <label className="block rounded-2xl border border-white/[0.08] bg-white/[0.02] px-4 py-3 transition-colors focus-within:border-white/30">
      <span className="mb-1 flex items-center gap-1.5 text-[0.7rem] font-medium uppercase tracking-[0.12em] text-faint">
        <span className="text-accent">{icon}</span>
        {label}
      </span>
      {children}
    </label>
  );
}

/* ── Step 4 · Success ─────────────────────────────────────────────────────── */
function SuccessStep({
  tenant,
  service,
  date,
  time,
  name,
  onReset,
}: {
  tenant: BookingTenant;
  service: Service | null;
  date: string;
  time: string;
  name: string;
  onReset: () => void;
}) {
  const where = [tenant.address_line, tenant.city].filter(Boolean).join(", ");
  const waText = [
    `Hola ${tenant.barber_name}! Confirmo mi turno 💈`,
    "",
    `👤 ${name}`,
    service ? `✂️ ${service.name}` : null,
    `📅 ${longDate(date)}`,
    `🕐 ${prettyTime(time)} hs`,
    where ? `📍 ${where} — ${tenant.studio_name}` : `📍 ${tenant.studio_name}`,
    "",
    "¡Gracias!",
  ]
    .filter((l) => l !== null)
    .join("\n");

  const firstName = name.trim().split(" ")[0] || name.trim();

  return (
    <div className="flex flex-col items-center py-2 text-center">
      <span className="pop-in relative flex h-20 w-20 items-center justify-center rounded-full bg-white/10">
        <span className="absolute inset-0 rounded-full border border-white/20 live-dot" />
        <span className="pop-in-delay flex h-14 w-14 items-center justify-center rounded-full bg-ink text-bg">
          <Check className="h-7 w-7" strokeWidth={2} />
        </span>
      </span>

      <h3 className="display mt-6 text-3xl text-ink">¡Turno reservado!</h3>
      <p className="mt-2 max-w-xs text-sm text-muted">
        Te espero, {firstName}. Mandame el detalle por WhatsApp para confirmar.
      </p>

      <div className="mt-6 w-full rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 text-left">
        <Row icon={<Calendar className="h-4 w-4" />} label="Día">
          <span>{longDate(date)}</span>
        </Row>
        <Row icon={<Clock className="h-4 w-4" />} label="Hora">
          {prettyTime(time)} hs
        </Row>
        {service && (
          <Row icon={<Scissors className="h-4 w-4" />} label="Servicio">
            {service.name}
          </Row>
        )}
        {where && (
          <Row icon={<MapPin className="h-4 w-4" />} label="Dónde">
            {where}
          </Row>
        )}
      </div>

      <a
        href={waHref(tenant.whatsapp, waText)}
        target="_blank"
        rel="noopener noreferrer"
        className="pressable group mt-5 inline-flex h-14 w-full items-center justify-center gap-3 rounded-full bg-ink pl-6 pr-3 text-base font-semibold text-bg"
      >
        <WhatsApp className="h-5 w-5" />
        Enviar confirmación por WhatsApp
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-bg/10 transition-transform duration-300 ease-[var(--ease-out)] group-hover:translate-x-1">
          <ArrowRight className="h-4 w-4" />
        </span>
      </a>

      <div className="mt-3 flex w-full flex-col gap-2 sm:flex-row">
        <a
          href={gcalHref(tenant, date, time, service)}
          target="_blank"
          rel="noopener noreferrer"
          className="pressable inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-white/10 py-3 text-sm font-medium text-ink hover:bg-white/[0.04]"
        >
          <Calendar className="h-4 w-4 text-accent" />
          Agendar
        </a>
        {tenant.maps_query && (
          <a
            href={mapsHref(tenant.maps_query)}
            target="_blank"
            rel="noopener noreferrer"
            className="pressable inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-white/10 py-3 text-sm font-medium text-ink hover:bg-white/[0.04]"
          >
            <MapPin className="h-4 w-4 text-accent" />
            Cómo llegar
          </a>
        )}
      </div>

      <button
        onClick={onReset}
        className="mt-4 text-xs font-medium text-faint underline-offset-4 hover:text-ink hover:underline"
      >
        Reservar otro turno
      </button>
    </div>
  );
}

function Row({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-white/[0.05] py-2 text-sm last:border-0">
      <span className="flex items-center gap-2 text-muted">
        <span className="text-accent">{icon}</span>
        {label}
      </span>
      <span className="text-right font-medium text-ink">{children}</span>
    </div>
  );
}

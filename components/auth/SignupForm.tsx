"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { signUpBarber, type SignupState } from "@/app/auth/actions";
import { createClient } from "@/lib/supabase/client";
import { PLATFORM, platformWa, paymentWaText } from "@/lib/platform";
import { price } from "@/lib/format";
import { cn } from "@/lib/cn";
import {
  ArrowRight,
  Calendar,
  Check,
  Copy,
  Eye,
  Lock,
  Mail,
  Spinner,
  Store,
  User,
  WhatsApp,
  X,
} from "@/components/icons";

const SLUG_RE = /^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$/;

type SlugState = "idle" | "short" | "checking" | "free" | "taken";

/** Deja solo [a-z0-9-] y colapsa guiones repetidos, sin recortar el guion final
 *  mientras se tipea (para que se pueda seguir escribiendo). */
function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 40);
}

/** Deriva un slug prolijo desde el nombre de la barbería: saca acentos, pasa a
 *  minúsculas, cambia lo no alfanumérico por guiones y recorta los extremos.
 *  "Barbería Central" → "barberia-central". */
function slugify(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // saca diacríticos (í→i, ñ→n, …)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-") // no-alfanumérico → guion
    .replace(/-{2,}/g, "-")
    .replace(/^-+/, "")
    .slice(0, 40)
    .replace(/-+$/, ""); // sin guion colgando al final
}

export function SignupForm() {
  const [state, action] = useActionState<SignupState, FormData>(signUpBarber, {
    error: null,
  });

  const supabase = useMemo(() => createClient(), []);
  const [studioName, setStudioName] = useState("");
  const [slug, setSlug] = useState("");
  // Mientras el barbero no toque el link a mano, se autocompleta con el nombre.
  const [slugEdited, setSlugEdited] = useState(false);
  const [slugState, setSlugState] = useState<SlugState>("idle");

  // El nombre de la barbería alimenta el preview y (si no lo editaron) el link.
  function onStudioName(value: string) {
    setStudioName(value);
    if (!slugEdited) setSlug(slugify(value));
  }

  // Editar el link a mano corta el autocompletado; vaciarlo lo vuelve a activar.
  function onSlug(value: string) {
    const s = sanitizeSlug(value);
    setSlug(s);
    setSlugEdited(s.length > 0);
  }

  // Chequeo de disponibilidad con debounce (corre también al autocompletar).
  useEffect(() => {
    if (!slug) {
      setSlugState("idle");
      return;
    }
    if (!SLUG_RE.test(slug)) {
      setSlugState("short");
      return;
    }
    setSlugState("checking");
    let cancelled = false;
    const t = setTimeout(async () => {
      const { data, error } = await supabase.rpc("slug_available", {
        p_slug: slug,
      });
      if (cancelled) return;
      if (error) setSlugState("idle");
      else setSlugState(data === false ? "taken" : "free");
    }, 450);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [slug, supabase]);

  // ── Cuenta creada: reveal de activación (alias + monto, al medio) ───────────
  if (state.ok) {
    return <ActivationReveal slug={state.slug ?? slug} barberName={state.barberName} />;
  }

  // ── Confirmación de email (solo si el operador activó "Confirm email") ──────
  if (state.needsConfirm) {
    return <ConfirmEmail />;
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Encabezado */}
      <header className="flex flex-col items-center text-center">
        <h1 className="display text-[2rem] leading-none text-ink sm:text-[2.35rem]">
          Creá tu turnero
        </h1>
        <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">
          Escribí el nombre de tu barbería y mirá cómo queda tu página. Se activa
          en minutos.
        </p>
      </header>

      {/* Preview en vivo — se arma mientras el barbero escribe el nombre */}
      <LivePreview studioName={studioName} slug={slug} slugState={slugState} />

      {/* Ver demo en vivo (turnero real, abre en otra pestaña) */}
      <a
        href="/demo"
        target="_blank"
        rel="noopener noreferrer"
        className="glow-soft pressable group inline-flex h-12 items-center justify-center gap-2.5 rounded-full border border-white/15 bg-white/[0.04] px-5 text-sm font-medium text-ink backdrop-blur-sm hover:border-white/30 hover:bg-white/[0.07]"
      >
        <Eye className="h-4 w-4 text-accent" />
        Ver una demo en vivo
        <ArrowRight className="h-4 w-4 text-faint transition-transform duration-300 ease-[var(--ease-out)] group-hover:translate-x-0.5" />
      </a>

      {/* Formulario */}
      <div className="rounded-[2rem] border border-white/10 bg-white/[0.03] p-2">
        <div className="rounded-[1.5rem] border border-white/[0.06] bg-surface/80 p-5 sm:p-6">
          <form action={action} className="flex flex-col gap-3">
            <StaggerField index={0}>
              <Field
                name="studio_name"
                label="Nombre de tu barbería"
                placeholder="Barbería Central"
                autoComplete="organization"
                icon={<Store className="h-4 w-4" />}
                value={studioName}
                onChange={(e) => onStudioName(e.target.value)}
                autoFocus
              />
            </StaggerField>

            {/* Link / slug — se autocompleta con el nombre, editable */}
            <StaggerField index={1}>
              <div
                className={cn(
                  "rounded-2xl border bg-white/[0.02] px-4 py-3 transition-colors focus-within:border-white/30",
                  slugState === "free"
                    ? "border-white/25"
                    : slugState === "taken"
                      ? "border-accent/40"
                      : "border-white/[0.08]",
                )}
              >
                <span className="mb-1.5 flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.12em] text-faint">
                  Tu link
                  {!slugEdited && slug && (
                    <span className="rounded-full bg-white/[0.06] px-1.5 py-0.5 text-[0.6rem] normal-case tracking-normal text-muted">
                      auto
                    </span>
                  )}
                </span>
                <div className="flex items-center gap-1">
                  <span className="shrink-0 text-sm text-muted">
                    {PLATFORM.domain}/
                  </span>
                  <input
                    name="slug"
                    value={slug}
                    onChange={(e) => onSlug(e.target.value)}
                    placeholder="tu-barberia"
                    inputMode="url"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    aria-label="Tu link"
                    className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-faint"
                  />
                  <SlugStatus state={slugState} />
                </div>
                <SlugHint state={slugState} />
              </div>
            </StaggerField>

            <StaggerField index={2}>
              <Field
                name="barber_name"
                label="Tu nombre"
                placeholder="Juan Pérez"
                autoComplete="name"
                icon={<User className="h-4 w-4" />}
              />
            </StaggerField>
            <StaggerField index={3}>
              <Field
                name="whatsapp"
                label="WhatsApp"
                placeholder="11 2345 6789"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                icon={<WhatsApp className="h-4 w-4" />}
              />
            </StaggerField>
            <StaggerField index={4}>
              <Field
                name="email"
                label="Email"
                placeholder="vos@email.com"
                type="email"
                inputMode="email"
                autoComplete="email"
                icon={<Mail className="h-4 w-4" />}
              />
            </StaggerField>
            <StaggerField index={5}>
              <Field
                name="password"
                label="Contraseña"
                placeholder="••••••••"
                type="password"
                autoComplete="new-password"
                hint="Mínimo 6 caracteres"
              />
            </StaggerField>

            {state.error && (
              <p className="flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm text-ink">
                <X className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                {state.error}
              </p>
            )}

            <StaggerField index={6}>
              <SubmitButton disabled={slugState === "taken"} />
            </StaggerField>

            <p className="mt-1 text-center text-sm text-muted">
              ¿Ya tenés cuenta?{" "}
              <Link
                href="/login"
                className="font-medium text-ink underline-offset-4 hover:underline"
              >
                Iniciá sesión
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

// ── Preview en vivo ───────────────────────────────────────────────────────────
/** Mini "página real" que se arma mientras el barbero escribe: barra de
 *  navegador con su link, nombre grande y un mock de reserva. */
function LivePreview({
  studioName,
  slug,
  slugState,
}: {
  studioName: string;
  slug: string;
  slugState: SlugState;
}) {
  const name = studioName.trim() || "Tu Barbería";
  const shownSlug = slug || "tu-barberia";
  const isPlaceholder = studioName.trim().length === 0;

  return (
    <div className="relative">
      {/* Glow ambiente detrás de la card */}
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-8 opacity-70"
        style={{
          background:
            "radial-gradient(55% 60% at 50% 25%, rgba(201,200,207,0.12) 0%, transparent 70%)",
        }}
      />
      <div className="relative overflow-hidden rounded-[1.6rem] border border-white/10 bg-gradient-to-b from-white/[0.06] to-white/[0.015] p-1 shadow-[0_28px_70px_-28px_rgba(0,0,0,0.95)]">
        {/* Barra de navegador */}
        <div className="flex items-center gap-2.5 px-4 pb-2 pt-3">
          <span className="flex shrink-0 gap-1.5" aria-hidden>
            <i className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <i className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <i className="h-2.5 w-2.5 rounded-full bg-white/15" />
          </span>
          <span className="flex min-w-0 flex-1 items-center gap-1.5 rounded-full bg-black/40 px-3 py-1.5 text-xs text-muted">
            <Lock className="h-3 w-3 shrink-0 text-faint" />
            <span className="truncate">
              {PLATFORM.domain}/
              <span className="text-ink">{shownSlug}</span>
            </span>
            {slugState === "free" && (
              <span className="pop-in ml-auto flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/12 text-ink">
                <Check className="h-3 w-3" />
              </span>
            )}
          </span>
        </div>

        {/* Cuerpo de la "página" */}
        <div className="rounded-[1.35rem] bg-bg/60 px-5 pb-6 pt-6 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-accent">
            <Store className="h-6 w-6" />
          </span>
          <h3
            className={cn(
              "display mt-3 line-clamp-2 text-[1.6rem] leading-tight transition-colors duration-300",
              isPlaceholder ? "text-muted/60" : "text-ink",
            )}
          >
            {name}
          </h3>
          <p className="mt-1 text-[0.72rem] uppercase tracking-[0.18em] text-faint">
            Barbería · Turnos 24/7
          </p>

          {/* Mock del botón de reserva */}
          <div className="sheen mt-4 flex items-center justify-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-bg">
            <Calendar className="h-4 w-4" />
            Reservá tu turno
          </div>

          {/* Mock de disponibilidad */}
          <div className="mt-3 flex items-center justify-center gap-1.5">
            {["9:00", "10:30", "12:00", "16:30"].map((t, i) => (
              <span
                key={t}
                className={cn(
                  "rounded-lg border border-white/8 px-2 py-1 text-[0.68rem]",
                  i === 0 ? "bg-white/[0.06] text-ink" : "text-muted",
                )}
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Reveal de activación (alias + monto) ──────────────────────────────────────
/** Pantalla de éxito: el alias del operador aparece al medio, grande y copiable,
 *  con el monto arriba. Cierra el onboarding con el paso de pago. */
function ActivationReveal({
  slug,
  barberName,
}: {
  slug: string;
  barberName?: string;
}) {
  const first = (barberName || "").trim().split(/\s+/)[0];

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      {/* Check */}
      <span className="pop-in relative flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-ink">
        <span
          aria-hidden
          className="pointer-events-none absolute -inset-4 opacity-80"
          style={{
            background:
              "radial-gradient(50% 50% at 50% 50%, rgba(201,200,207,0.22) 0%, transparent 70%)",
          }}
        />
        <Check className="relative h-7 w-7" />
      </span>

      <div className="pop-in-delay">
        <h1 className="display text-3xl text-ink">
          ¡Listo{first ? `, ${first}` : ""}!
        </h1>
        <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-muted">
          Tu turnero ya existe. Un último paso para ponerlo online.
        </p>
      </div>

      {/* Su link */}
      <span
        className="rise-in inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-sm text-muted"
        style={{ ["--stagger" as string]: "60ms" }}
      >
        <Lock className="h-3.5 w-3.5 text-faint" />
        {PLATFORM.domain}/<span className="font-medium text-ink">{slug}</span>
      </span>

      {/* Centrepiece: monto + alias, al medio y grande */}
      <div
        className="rise-in w-full rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-2"
        style={{ ["--stagger" as string]: "140ms" }}
      >
        <div className="rounded-[1.25rem] border border-white/[0.06] bg-surface/70 px-5 py-7">
          <span className="eyebrow text-faint">Para activar, transferí</span>
          <div className="display mt-2.5 text-[3.25rem] leading-none text-ink">
            {price(PLATFORM.priceARS)}
          </div>
          <span className="mt-4 block text-[0.7rem] uppercase tracking-[0.22em] text-faint">
            al alias
          </span>
          <CopyAlias />
          <p className="mt-4 text-xs text-muted">
            Precio final · sin comisiones ni permanencia
          </p>
        </div>
      </div>

      {/* CTA WhatsApp + panel */}
      <div
        className="rise-in flex w-full flex-col gap-2.5"
        style={{ ["--stagger" as string]: "220ms" }}
      >
        <a
          href={platformWa(paymentWaText(slug))}
          target="_blank"
          rel="noopener noreferrer"
          className="pressable group flex h-14 w-full items-center justify-center gap-3 rounded-full bg-ink text-base font-semibold text-bg"
        >
          <WhatsApp className="h-5 w-5" />
          Enviar comprobante
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-bg text-ink transition-transform duration-300 ease-[var(--ease-out)] group-hover:translate-x-1">
            <ArrowRight className="h-4 w-4" />
          </span>
        </a>
        <Link
          href="/panel"
          className="pressable inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.02] text-sm font-medium text-ink hover:border-white/20"
        >
          <Eye className="h-4 w-4 text-faint" />
          Ir a mi panel
          <span className="text-faint">·</span>
          <span className="text-muted">configuralo mientras esperás</span>
        </Link>
      </div>
    </div>
  );
}

/** Alias del operador, grande y centrado, con copiar-al-portapapeles. */
function CopyAlias() {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(PLATFORM.alias);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard no disponible — el alias igual está a la vista */
    }
  }

  return (
    <div className="mt-1.5 flex flex-col items-center">
      <button
        type="button"
        onClick={copy}
        aria-label={`Copiar alias ${PLATFORM.alias}`}
        className="pressable group inline-flex items-center gap-2.5 rounded-2xl border border-white/12 bg-white/[0.04] px-5 py-3 hover:border-white/30 hover:bg-white/[0.07]"
      >
        <span className="display text-[2rem] leading-none text-ink sm:text-[2.35rem]">
          {PLATFORM.alias}
        </span>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-muted transition-colors group-hover:text-ink">
          {copied ? (
            <Check className="h-4 w-4 text-ink" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
        </span>
      </button>
      <span
        className={cn(
          "mt-2 text-xs transition-opacity duration-200",
          copied ? "text-ink opacity-100" : "text-faint opacity-70",
        )}
        aria-live="polite"
      >
        {copied ? "¡Copiado!" : "Tocá para copiar"}
      </span>
    </div>
  );
}

// ── Confirmá tu email (fallback si el operador exige confirmación) ────────────
function ConfirmEmail() {
  return (
    <div className="flex flex-col items-center gap-5 py-4 text-center">
      <span className="pop-in flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-accent">
        <Mail className="h-7 w-7" />
      </span>
      <div className="pop-in-delay">
        <p className="display text-2xl text-ink">Revisá tu email</p>
        <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-muted">
          Te enviamos un email para confirmar tu cuenta. Confirmalo y después
          iniciá sesión.
        </p>
      </div>
      <Link
        href="/login"
        className="pressable group mt-1 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-ink px-6 text-sm font-semibold text-bg"
      >
        Ir a iniciar sesión
        <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-[var(--ease-out)] group-hover:translate-x-0.5" />
      </Link>
    </div>
  );
}

// ── Envoltorio de entrada escalonada ──────────────────────────────────────────
function StaggerField({
  index,
  children,
}: {
  index: number;
  children: React.ReactNode;
}) {
  return (
    <div
      className="field-in"
      style={{ ["--stagger" as string]: `${index * 70}ms` }}
    >
      {children}
    </div>
  );
}

// ── Botón de envío ────────────────────────────────────────────────────────────
function SubmitButton({ disabled }: { disabled?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="pressable group mt-1 inline-flex h-14 items-center justify-center gap-3 rounded-full bg-ink pl-7 pr-3 text-base font-semibold text-bg disabled:opacity-60"
    >
      {pending ? (
        <>
          <Spinner className="h-5 w-5 animate-spin" />
          Creando tu turnero…
        </>
      ) : (
        <>
          Crear mi turnero
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-bg text-ink transition-transform duration-300 ease-[var(--ease-out)] group-hover:translate-x-1">
            <ArrowRight className="h-4 w-4" />
          </span>
        </>
      )}
    </button>
  );
}

// ── Estado del slug ───────────────────────────────────────────────────────────
function SlugStatus({ state }: { state: SlugState }) {
  if (state === "checking")
    return <Spinner className="h-4 w-4 shrink-0 animate-spin text-faint" />;
  if (state === "free")
    return (
      <span className="pop-in flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-ink">
        <Check className="h-3.5 w-3.5" />
      </span>
    );
  if (state === "taken")
    return (
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/20 text-accent">
        <X className="h-3.5 w-3.5" />
      </span>
    );
  return null;
}

function SlugHint({ state }: { state: SlugState }) {
  const map: Partial<Record<SlugState, string>> = {
    short: "Entre 3 y 40 caracteres. Solo letras, números y guiones.",
    free: "¡Está libre! Es tuyo.",
    taken: "Ese link ya está tomado. Probá otro.",
  };
  const text = map[state];
  if (!text) return null;
  return (
    <p
      className={cn(
        "mt-1.5 text-xs",
        state === "free" ? "text-ink" : state === "taken" ? "text-accent" : "text-faint",
      )}
    >
      {text}
    </p>
  );
}

// ── Campo genérico ────────────────────────────────────────────────────────────
function Field({
  name,
  label,
  icon,
  hint,
  ...input
}: {
  name: string;
  label: string;
  icon?: React.ReactNode;
  hint?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block rounded-2xl border border-white/[0.08] bg-white/[0.02] px-4 py-3 transition-colors focus-within:border-white/30">
      <span className="mb-1 block text-[0.7rem] font-medium uppercase tracking-[0.12em] text-faint">
        {label}
      </span>
      <div className="flex items-center gap-2.5">
        {icon && <span className="shrink-0 text-faint">{icon}</span>}
        <input
          name={name}
          className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-faint"
          {...input}
        />
      </div>
      {hint && <p className="mt-1 text-xs text-faint">{hint}</p>}
    </label>
  );
}

"use client";

import Link from "next/link";
import Image from "next/image";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { signUpBarber, type SignupState } from "@/app/auth/actions";
import { createClient } from "@/lib/supabase/client";
import { PLATFORM, platformWa, paymentWaText } from "@/lib/platform";
import { price } from "@/lib/format";
import { cn } from "@/lib/cn";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Eye,
  Link as LinkIcon,
  Lock,
  Mail,
  Spinner,
  Store,
  User,
  WhatsApp,
  X,
} from "@/components/icons";

const SLUG_RE = /^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
    .replace(/[̀-ͯ]/g, "") // saca diacríticos (í→i, ñ→n, …)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-") // no-alfanumérico → guion
    .replace(/-{2,}/g, "-")
    .replace(/^-+/, "")
    .slice(0, 40)
    .replace(/-+$/, ""); // sin guion colgando al final
}

const TOTAL_STEPS = 6;
const LAST_STEP = TOTAL_STEPS - 1;
const FIELD_ORDER = [
  "barber_name",
  "studio_name",
  "slug",
  "whatsapp",
  "email",
  "password",
] as const;

export function SignupForm() {
  const [state, action] = useActionState<SignupState, FormData>(signUpBarber, {
    error: null,
  });

  const supabase = useMemo(() => createClient(), []);

  // Wizard
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1); // 1 = adelante, -1 = atrás (anima el slide)

  // Datos
  const [barberName, setBarberName] = useState("");
  const [studioName, setStudioName] = useState("");
  const [slug, setSlug] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // El link se autocompleta con el nombre mientras no lo toquen a mano.
  const [slugEdited, setSlugEdited] = useState(false);
  const [slugState, setSlugState] = useState<SlugState>("idle");

  const inputRef = useRef<HTMLInputElement>(null);
  const firstName = barberName.trim().split(/\s+/)[0] || "";

  function onStudioName(value: string) {
    setStudioName(value);
    if (!slugEdited) setSlug(slugify(value));
  }
  function onSlug(value: string) {
    const s = sanitizeSlug(value);
    setSlug(s);
    setSlugEdited(s.length > 0);
  }

  // Chequeo de disponibilidad del link (debounce).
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
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [slug, supabase]);

  // Foco automático al entrar a cada paso (best-effort en mobile).
  useEffect(() => {
    const id = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.clearTimeout(id);
  }, [step]);

  function canAdvance(s = step): boolean {
    switch (s) {
      case 0:
        return barberName.trim().length >= 2;
      case 1:
        return studioName.trim().length >= 1;
      case 2:
        return (
          SLUG_RE.test(slug) && slugState !== "taken" && slugState !== "checking"
        );
      case 3:
        return whatsapp.replace(/\D/g, "").length >= 8;
      case 4:
        return EMAIL_RE.test(email.trim());
      case 5:
        return password.length >= 6;
      default:
        return false;
    }
  }

  function next() {
    if (step < LAST_STEP && canAdvance()) {
      setDir(1);
      setStep((s) => s + 1);
    }
  }
  function back() {
    if (step > 0) {
      setDir(-1);
      setStep((s) => s - 1);
    }
  }

  // ── Cuenta creada: reveal de activación (alias + monto, al medio) ───────────
  if (state.ok) {
    return (
      <Screen>
        <ActivationReveal
          slug={state.slug ?? slug}
          barberName={state.barberName ?? barberName}
        />
      </Screen>
    );
  }

  // ── Confirmá tu email (solo si el operador exige confirmación) ──────────────
  if (state.needsConfirm) {
    return (
      <Screen>
        <ConfirmEmail />
      </Screen>
    );
  }

  // Todos los valores viajan como hidden inputs; el input visible del paso actual
  // lleva el `name` real (así no se duplican y andan los password managers).
  const values: Record<string, string> = {
    barber_name: barberName,
    studio_name: studioName,
    slug,
    whatsapp,
    email,
    password,
  };
  const currentField = FIELD_ORDER[step];

  return (
    <div className="relative mx-auto flex min-h-[100dvh] w-full max-w-md flex-col px-6 pb-8">
      {/* Volver — flota arriba a la izquierda para no descentrar la barra */}
      <button
        type="button"
        onClick={back}
        aria-label="Volver"
        className={cn(
          "pressable absolute left-4 top-5 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-muted hover:text-ink",
          step === 0 && "pointer-events-none opacity-0",
        )}
      >
        <ArrowLeft className="h-4 w-4" />
      </button>

      {/* Header: logo prominente + progreso centrado y a todo el ancho */}
      <header className="flex flex-col items-center gap-3 pt-5">
        <Image
          src={PLATFORM.logo}
          alt={PLATFORM.name}
          width={1079}
          height={188}
          priority
          className="h-7 w-auto opacity-95 invert"
        />
        <div className="w-full">
          <p className="mb-2 text-center text-[0.7rem] font-medium uppercase tracking-[0.16em] text-faint">
            Paso {step + 1} de {TOTAL_STEPS}
          </p>
          <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className="h-full rounded-full bg-ink transition-[width] duration-500 ease-[var(--ease-out)]"
              style={{ width: `${((step + 1) / TOTAL_STEPS) * 100}%` }}
            />
          </div>
        </div>
      </header>

      <form
        action={action}
        onSubmit={(e) => {
          // Solo el último paso, y solo si es válido, puede enviar el formulario
          // (evita que un Enter salte el botón deshabilitado).
          if (step !== LAST_STEP || !canAdvance()) e.preventDefault();
        }}
        className="flex flex-col pt-8"
      >
        {/* Valores de los pasos que no están a la vista */}
        {FIELD_ORDER.filter((f) => f !== currentField).map((f) => (
          <input key={f} type="hidden" name={f} value={values[f]} />
        ))}

        {/* Cuerpo del paso — cambiar la key remonta el nodo y reproduce el slide */}
        <div key={step} data-dir={dir} className="booking-step">
          {step === 0 && (
            <StepText
              icon={<User className="h-4 w-4" />}
              eyebrow="Empecemos"
              question="¿Cómo te llamás?"
              hint="Así te vamos a saludar en tu panel."
            >
              <TextInput
                ref={inputRef}
                name="barber_name"
                value={barberName}
                onChange={setBarberName}
                placeholder="Juan Pérez"
                autoComplete="name"
                enterKeyHint="next"
                onEnter={next}
              />
            </StepText>
          )}

          {step === 1 && (
            <StepText
              icon={<Store className="h-4 w-4" />}
              eyebrow={firstName ? `Un gusto, ${firstName}` : "Tu barbería"}
              question="¿Cómo se llama tu barbería?"
              hint="El nombre que van a ver tus clientes."
            >
              <TextInput
                ref={inputRef}
                name="studio_name"
                value={studioName}
                onChange={onStudioName}
                placeholder="Barbería Central"
                autoComplete="organization"
                enterKeyHint="next"
                onEnter={next}
              />
            </StepText>
          )}

          {step === 2 && (
            <StepText
              icon={<LinkIcon className="h-4 w-4" />}
              eyebrow="Tu dirección"
              question="Este va a ser tu link"
              hint="Lo armamos con tu barbería. Podés cambiarlo."
            >
              <SlugField
                slug={slug}
                slugState={slugState}
                slugEdited={slugEdited}
                onChange={onSlug}
                onEnter={next}
                inputRef={inputRef}
              />
            </StepText>
          )}

          {step === 3 && (
            <StepText
              icon={<WhatsApp className="h-4 w-4" />}
              eyebrow="Contacto"
              question="¿Tu WhatsApp?"
              hint="Con característica, sin el 0 ni el 15."
            >
              <TextInput
                ref={inputRef}
                name="whatsapp"
                value={whatsapp}
                onChange={setWhatsapp}
                placeholder="11 2345 6789"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                enterKeyHint="next"
                onEnter={next}
              />
            </StepText>
          )}

          {step === 4 && (
            <StepText
              icon={<Mail className="h-4 w-4" />}
              eyebrow="Tu acceso"
              question="¿Tu email?"
              hint="Con esto entrás a tu panel."
            >
              <TextInput
                ref={inputRef}
                name="email"
                value={email}
                onChange={setEmail}
                placeholder="vos@email.com"
                type="email"
                inputMode="email"
                autoComplete="email"
                enterKeyHint="next"
                onEnter={next}
              />
            </StepText>
          )}

          {step === 5 && (
            <StepText
              icon={<Lock className="h-4 w-4" />}
              eyebrow="Último paso"
              question="Creá una contraseña"
              hint="Mínimo 6 caracteres."
            >
              <TextInput
                ref={inputRef}
                name="password"
                value={password}
                onChange={setPassword}
                placeholder="••••••••"
                type="password"
                autoComplete="new-password"
                enterKeyHint="go"
              />
            </StepText>
          )}

          {state.error && (
            <p className="mt-4 flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm text-ink">
              <X className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              {state.error}
            </p>
          )}
        </div>

        {/* Botón — fuera del nodo animado: no se re-anima y queda siempre justo
            abajo del cajón de texto, en todos los pasos */}
        <div className="mt-4">
          {step === LAST_STEP ? (
            <SubmitButton disabled={!canAdvance()} />
          ) : (
            <ContinueButton disabled={!canAdvance()} onClick={next} />
          )}
        </div>

        {step === 0 && (
          <div className="mt-6 flex flex-col items-center gap-3 text-center">
            <a
              href="/demo"
              target="_blank"
              rel="noopener noreferrer"
              className="glow-soft pressable group inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/12 bg-white/[0.03] px-5 text-sm font-medium text-ink hover:border-white/25"
            >
              <Eye className="h-4 w-4 text-accent" />
              Ver una demo primero
            </a>
            <p className="text-sm text-muted">
              ¿Ya tenés cuenta?{" "}
              <Link
                href="/login"
                className="font-medium text-ink underline-offset-4 hover:underline"
              >
                Iniciá sesión
              </Link>
            </p>
          </div>
        )}
      </form>
    </div>
  );
}

// ── Layout de pantalla completa (reveal / confirm) ────────────────────────────
function Screen({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative mx-auto flex min-h-[100dvh] w-full max-w-md flex-col justify-center px-6 py-12">
      {children}
    </div>
  );
}

// ── Encabezado de paso (ícono + eyebrow + pregunta + input) ────────────────────
function StepText({
  icon,
  eyebrow,
  question,
  hint,
  children,
}: {
  icon: React.ReactNode;
  eyebrow: string;
  question: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      {/* Cabecera con alto reservado: el input y el botón caen siempre a la misma
          altura, ocupe la pregunta una o dos líneas. */}
      <div className="min-h-[8.5rem]">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[0.7rem] font-medium uppercase tracking-[0.14em] text-muted">
          <span className="text-accent">{icon}</span>
          {eyebrow}
        </span>
        <h1 className="display mt-4 text-[1.9rem] leading-[1.1] text-ink sm:text-[2.3rem]">
          {question}
        </h1>
        {hint && <p className="mt-2 text-sm text-muted">{hint}</p>}
      </div>
      <div className="mt-5">{children}</div>
    </div>
  );
}

// ── Input de texto grande (mobile-first). React 19: ref como prop normal. ──────
function TextInput({
  ref,
  name,
  value,
  onChange,
  onEnter,
  icon,
  type = "text",
  ...rest
}: {
  ref?: React.Ref<HTMLInputElement>;
  name: string;
  value: string;
  onChange: (v: string) => void;
  onEnter?: () => void;
  icon?: React.ReactNode;
  type?: string;
} & Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "name" | "value" | "onChange" | "type" | "ref"
>) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-4 transition-colors focus-within:border-white/35">
      {icon && <span className="shrink-0 text-faint">{icon}</span>}
      <input
        ref={ref}
        name={name}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && onEnter) {
            e.preventDefault();
            onEnter();
          }
        }}
        className="min-w-0 flex-1 bg-transparent text-lg text-ink outline-none placeholder:text-faint"
        {...rest}
      />
    </div>
  );
}

// ── Campo de link con mini preview de navegador + disponibilidad ──────────────
function SlugField({
  slug,
  slugState,
  slugEdited,
  onChange,
  onEnter,
  inputRef,
}: {
  slug: string;
  slugState: SlugState;
  slugEdited: boolean;
  onChange: (v: string) => void;
  onEnter: () => void;
  inputRef: React.Ref<HTMLInputElement>;
}) {
  const shownSlug = slug || "tu-barberia";
  return (
    <div>
      {/* Mini barra de navegador con el link en vivo */}
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.05] to-white/[0.01] p-1">
        <div className="flex items-center gap-2 px-3 py-2">
          <span className="flex shrink-0 gap-1.5" aria-hidden>
            <i className="h-2 w-2 rounded-full bg-white/15" />
            <i className="h-2 w-2 rounded-full bg-white/15" />
            <i className="h-2 w-2 rounded-full bg-white/15" />
          </span>
          <span className="flex min-w-0 flex-1 items-center gap-1.5 rounded-full bg-black/40 px-3 py-1.5 text-xs text-muted">
            <Lock className="h-3 w-3 shrink-0 text-faint" />
            <span className="truncate">
              {PLATFORM.domain}/<span className="text-ink">{shownSlug}</span>
            </span>
          </span>
        </div>
      </div>

      {/* Input editable del slug */}
      <div
        className={cn(
          "mt-3 flex items-center gap-1 rounded-2xl border bg-white/[0.03] px-4 py-4 transition-colors focus-within:border-white/35",
          slugState === "free"
            ? "border-white/30"
            : slugState === "taken"
              ? "border-accent/40"
              : "border-white/10",
        )}
      >
        <span className="shrink-0 text-base text-muted">{PLATFORM.domain}/</span>
        <input
          ref={inputRef}
          name="slug"
          value={slug}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onEnter();
            }
          }}
          placeholder="tu-barberia"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          aria-label="Tu link"
          className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-faint"
        />
        <SlugStatus state={slugState} />
      </div>

      <SlugHint state={slugState} slugEdited={slugEdited} slug={slug} />
    </div>
  );
}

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

function SlugHint({
  state,
  slugEdited,
  slug,
}: {
  state: SlugState;
  slugEdited: boolean;
  slug: string;
}) {
  const map: Partial<Record<SlugState, string>> = {
    short: "Entre 3 y 40 caracteres. Solo letras, números y guiones.",
    free: "¡Está libre! Es tuyo.",
    taken: "Ese link ya está tomado. Probá otro.",
  };
  const text = map[state];
  if (!text) {
    if (!slugEdited && slug)
      return (
        <p className="mt-2 text-xs text-faint">
          Se completó solo con tu barbería.
        </p>
      );
    return null;
  }
  return (
    <p
      className={cn(
        "mt-2 text-xs",
        state === "free"
          ? "text-ink"
          : state === "taken"
            ? "text-accent"
            : "text-faint",
      )}
    >
      {text}
    </p>
  );
}

// ── Botones ───────────────────────────────────────────────────────────────────
function ContinueButton({
  disabled,
  onClick,
}: {
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="pressable group inline-flex h-14 w-full items-center justify-center gap-3 rounded-full bg-ink pl-7 pr-3 text-base font-semibold text-bg disabled:opacity-40"
    >
      Continuar
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-bg text-ink transition-transform duration-300 ease-[var(--ease-out)] group-hover:translate-x-1">
        <ArrowRight className="h-4 w-4" />
      </span>
    </button>
  );
}

function SubmitButton({ disabled }: { disabled?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="pressable group inline-flex h-14 w-full items-center justify-center gap-3 rounded-full bg-ink pl-7 pr-3 text-base font-semibold text-bg disabled:opacity-40"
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

// ── Reveal de activación (alias + monto) ──────────────────────────────────────
/** El alias del operador aparece al medio, grande y copiable, con el monto
 *  arriba. Cierra el onboarding con el paso de pago. */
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
    <div className="flex flex-col items-center gap-5 text-center">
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

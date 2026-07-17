"use client";

import Link from "next/link";
import Image from "next/image";
import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { signUpBarber, type SignupState } from "@/app/auth/actions";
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

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const TOTAL_STEPS = 5;
const LAST_STEP = TOTAL_STEPS - 1;
const FIELD_ORDER = [
  "barber_name",
  "studio_name",
  "whatsapp",
  "email",
  "password",
] as const;

export function SignupForm() {
  const [state, action] = useActionState<SignupState, FormData>(signUpBarber, {
    error: null,
  });

  // Wizard
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1); // 1 = adelante, -1 = atrás (anima el slide)

  // Datos (el link se genera solo del nombre de la barbería, en el server)
  const [barberName, setBarberName] = useState("");
  const [studioName, setStudioName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const inputRef = useRef<HTMLInputElement>(null);
  const firstName = barberName.trim().split(/\s+/)[0] || "";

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
        return studioName.trim().length >= 2;
      case 2:
        return whatsapp.replace(/\D/g, "").length >= 8;
      case 3:
        return EMAIL_RE.test(email.trim());
      case 4:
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

  // ── Cuenta creada: reveal de activación (link + alias + monto) ──────────────
  if (state.ok) {
    return (
      <Screen>
        <ActivationReveal
          slug={state.slug ?? ""}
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
              hint="El nombre que van a ver tus clientes. Con esto armamos tu link."
            >
              <TextInput
                ref={inputRef}
                name="studio_name"
                value={studioName}
                onChange={setStudioName}
                placeholder="Barbería Central"
                autoComplete="organization"
                enterKeyHint="next"
                onEnter={next}
              />
            </StepText>
          )}

          {step === 2 && (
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

          {step === 3 && (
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

          {step === 4 && (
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

// ── Reveal de activación (link + alias + monto) ───────────────────────────────
/** Cierra el onboarding: el link aparece al final para copiar y compartir, y
 *  el alias del operador queda al medio, grande y copiable, con el monto. */
function ActivationReveal({
  slug,
  barberName,
}: {
  slug: string;
  barberName?: string;
}) {
  const first = (barberName || "").trim().split(/\s+/)[0];

  return (
    <div className="flex flex-col items-center gap-5 text-center">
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
          Tu turnero ya existe. Copiá tu link y activalo para salir online.
        </p>
      </div>

      {/* Tu link — al final, para copiar y compartir */}
      <CopyLink slug={slug} />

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

/** Tu link, en un bloque copiable (copia la URL completa al portapapeles). */
function CopyLink({ slug }: { slug: string }) {
  const [copied, setCopied] = useState(false);
  const shown = `${PLATFORM.domain}/${slug}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(`https://${shown}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard no disponible — el link igual está a la vista */
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copiar tu link ${shown}`}
      className="rise-in pressable group flex w-full items-center gap-3 rounded-2xl border border-white/12 bg-white/[0.04] p-3.5 text-left hover:border-white/25 hover:bg-white/[0.06]"
      style={{ ["--stagger" as string]: "60ms" }}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-accent">
        <LinkIcon className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="eyebrow block text-faint">Tu link · copialo y compartilo</span>
        <span className="mt-0.5 block truncate text-[0.95rem] font-medium text-ink">
          {shown}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-white/[0.06] px-3 py-2 text-xs font-medium text-muted transition-colors group-hover:text-ink">
        {copied ? (
          <>
            <Check className="h-4 w-4 text-ink" />
            ¡Copiado!
          </>
        ) : (
          <>
            <Copy className="h-4 w-4" />
            Copiar
          </>
        )}
      </span>
    </button>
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

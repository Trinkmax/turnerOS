"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { signUpBarber, type SignupState } from "@/app/auth/actions";
import { createClient } from "@/lib/supabase/client";
import { PLATFORM } from "@/lib/platform";
import { cn } from "@/lib/cn";
import {
  ArrowRight,
  Check,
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

export function SignupForm() {
  const [state, action] = useActionState<SignupState, FormData>(signUpBarber, {
    error: null,
  });

  const supabase = useMemo(() => createClient(), []);
  const [slug, setSlug] = useState("");
  const [slugState, setSlugState] = useState<SlugState>("idle");

  // Chequeo de disponibilidad con debounce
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

  // Pantalla de "revisá tu email"
  if (state.needsConfirm) {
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

  return (
    <form action={action} className="flex flex-col gap-3">
      <Field
        name="studio_name"
        label="Nombre de tu barbería"
        placeholder="Barbería Central"
        autoComplete="organization"
        icon={<Store className="h-4 w-4" />}
        autoFocus
      />
      <Field
        name="barber_name"
        label="Tu nombre"
        placeholder="Juan Pérez"
        autoComplete="name"
        icon={<User className="h-4 w-4" />}
      />

      {/* Link / slug con preview y disponibilidad */}
      <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] px-4 py-3 transition-colors focus-within:border-white/30">
        <span className="mb-1.5 block text-[0.7rem] font-medium uppercase tracking-[0.12em] text-faint">
          Tu link
        </span>
        <div className="flex items-center gap-1">
          <span className="shrink-0 text-sm text-muted">
            {PLATFORM.domain}/
          </span>
          <input
            name="slug"
            value={slug}
            onChange={(e) => setSlug(sanitizeSlug(e.target.value))}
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

      <Field
        name="whatsapp"
        label="WhatsApp"
        placeholder="11 2345 6789"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        icon={<WhatsApp className="h-4 w-4" />}
      />
      <Field
        name="email"
        label="Email"
        placeholder="vos@email.com"
        type="email"
        inputMode="email"
        autoComplete="email"
        icon={<Mail className="h-4 w-4" />}
      />
      <Field
        name="password"
        label="Contraseña"
        placeholder="••••••••"
        type="password"
        autoComplete="new-password"
        hint="Mínimo 6 caracteres"
      />

      {state.error && (
        <p className="flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm text-ink">
          <X className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          {state.error}
        </p>
      )}

      <SubmitButton disabled={slugState === "taken"} />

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
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-ink">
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

"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { signInBarber, type LoginState } from "@/app/auth/actions";
import { ArrowRight, Mail, Spinner, X } from "@/components/icons";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState<LoginState, FormData>(signInBarber, {
    error: null,
  });

  return (
    <form action={action} className="flex flex-col gap-3">
      {next && <input type="hidden" name="next" value={next} />}

      <label className="block rounded-2xl border border-white/[0.08] bg-white/[0.02] px-4 py-3 transition-colors focus-within:border-white/30">
        <span className="mb-1 block text-[0.7rem] font-medium uppercase tracking-[0.12em] text-faint">
          Email
        </span>
        <div className="flex items-center gap-2.5">
          <span className="shrink-0 text-faint">
            <Mail className="h-4 w-4" />
          </span>
          <input
            type="email"
            name="email"
            autoFocus
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            placeholder="vos@email.com"
            className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-faint"
          />
        </div>
      </label>

      <label className="block rounded-2xl border border-white/[0.08] bg-white/[0.02] px-4 py-3 transition-colors focus-within:border-white/30">
        <span className="mb-1 block text-[0.7rem] font-medium uppercase tracking-[0.12em] text-faint">
          Contraseña
        </span>
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          placeholder="••••••••"
          className="w-full bg-transparent text-base text-ink outline-none placeholder:text-faint"
        />
      </label>

      {state.error && (
        <p className="flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm text-ink">
          <X className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          {state.error}
        </p>
      )}

      <SubmitButton />

      <p className="mt-1 text-center text-sm text-muted">
        ¿No tenés cuenta?{" "}
        <Link
          href="/signup"
          className="font-medium text-ink underline-offset-4 hover:underline"
        >
          Creá tu turnero
        </Link>
      </p>
    </form>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="pressable group mt-1 inline-flex h-14 items-center justify-center gap-3 rounded-full bg-ink pl-7 pr-3 text-base font-semibold text-bg disabled:opacity-70"
    >
      {pending ? (
        <>
          <Spinner className="h-5 w-5 animate-spin" />
          Entrando…
        </>
      ) : (
        <>
          Entrar
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-bg text-ink transition-transform duration-300 ease-[var(--ease-out)] group-hover:translate-x-1">
            <ArrowRight className="h-4 w-4" />
          </span>
        </>
      )}
    </button>
  );
}

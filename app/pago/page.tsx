import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getMyTenant } from "@/lib/data";
import {
  PLATFORM,
  platformWa,
  paymentWaText,
  supportWaText,
} from "@/lib/platform";
import { price } from "@/lib/format";
import { signOutAction } from "@/app/auth/actions";
import { ArrowRight, Clock, Eye, WhatsApp } from "@/components/icons";

export const metadata: Metadata = {
  title: "Activá tu turnero",
  description: "Activá tu cuenta de turnerOS enviando el comprobante de pago.",
};

export default async function PagoPage() {
  const tenant = await getMyTenant();
  if (!tenant) redirect("/login");
  if (tenant.status === "active") redirect("/panel");

  const firstName = (tenant.barber_name || "").trim().split(/\s+/)[0];
  const suspended = tenant.status === "suspended";

  return (
    <main className="relative flex min-h-[100dvh] flex-col items-center justify-center px-6 py-14">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-80 opacity-50"
        style={{
          background:
            "radial-gradient(60% 60% at 50% 0%, rgba(200,200,210,0.07) 0%, transparent 70%)",
        }}
      />

      <div className="relative w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <Image
            src={PLATFORM.logo}
            alt={PLATFORM.name}
            width={1079}
            height={188}
            priority
            className="h-7 w-auto opacity-90 invert"
          />
          <span className="eyebrow mt-7 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-faint">
            <span className="h-1.5 w-1.5 rounded-full bg-accent live-dot" />
            {suspended ? "Cuenta suspendida" : "Cuenta pendiente"}
          </span>
          <h1 className="display mt-5 text-3xl text-ink">
            {firstName ? `Hola ${firstName}, ` : ""}activá tu turnero
          </h1>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
            {suspended
              ? "Tu cuenta está pausada. Reactivala enviando el comprobante del último pago."
              : "Ya casi está. Un último paso para poner tu barbería online."}
          </p>
        </div>

        <div className="rounded-[2rem] border border-white/10 bg-white/[0.03] p-2">
          <div className="rounded-[1.5rem] border border-white/[0.06] bg-surface/80 p-6">
            {/* Instrucción de pago */}
            <div className="flex flex-col gap-1">
              <span className="eyebrow text-faint">Para activar</span>
              <p className="text-[0.95rem] leading-relaxed text-ink">
                Enviá el comprobante de{" "}
                <span className="font-semibold text-ink">
                  {price(PLATFORM.priceARS)}
                </span>{" "}
                a{" "}
                <span className="font-semibold text-ink">{PLATFORM.alias}</span>{" "}
                por WhatsApp y activamos tu cuenta al instante.
              </p>
            </div>

            {/* CTA WhatsApp */}
            <a
              href={platformWa(paymentWaText(tenant.slug))}
              target="_blank"
              rel="noopener noreferrer"
              className="pressable group mt-5 flex h-14 w-full items-center justify-center gap-3 rounded-full bg-ink text-base font-semibold text-bg"
            >
              <WhatsApp className="h-5 w-5" />
              Enviar comprobante
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-bg text-ink transition-transform duration-300 ease-[var(--ease-out)] group-hover:translate-x-1">
                <ArrowRight className="h-4 w-4" />
              </span>
            </a>

            {/* Su link */}
            <div className="mt-5 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
              <span className="eyebrow text-faint">Tu turnero</span>
              <p className="mt-1.5 break-all font-display text-lg text-ink">
                {PLATFORM.domain}/{tenant.slug}
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
                <Clock className="h-3.5 w-3.5 shrink-0 text-faint" />
                Próximamente, hasta confirmar el pago.
              </p>
            </div>

            {/* Secundarios */}
            <div className="mt-5 flex flex-col gap-2.5">
              <Link
                href="/panel"
                className="pressable group inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.02] text-sm font-medium text-ink hover:border-white/20"
              >
                <Eye className="h-4 w-4 text-faint" />
                Ir a mi panel
                <span className="text-faint">·</span>
                <span className="text-muted">configuralo mientras esperás</span>
              </Link>

              <form action={signOutAction}>
                <button
                  type="submit"
                  className="pressable inline-flex h-11 w-full items-center justify-center rounded-full text-sm font-medium text-muted hover:text-ink"
                >
                  Salir
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Soporte */}
        <p className="mt-6 text-center text-xs text-muted">
          ¿Alguna duda?{" "}
          <a
            href={platformWa(supportWaText(tenant.slug))}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-ink underline-offset-4 hover:underline"
          >
            Escribinos por WhatsApp
          </a>
        </p>
      </div>
    </main>
  );
}

import Link from "next/link";
import { PLATFORM } from "@/lib/platform";
import { Scissors } from "@/components/icons";
import { CtaLink } from "@/components/marketing/ui";

/**
 * Branded turnerOS 404. Reached when a barber slug does not exist yet — hence
 * the invitation to claim it.
 */
export default function NotFound() {
  return (
    <main className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden px-6 py-20 text-center">
      {/* Ambient glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 h-[70vh] w-[130vw] -translate-x-1/2 -translate-y-1/2 opacity-70"
        style={{
          background:
            "radial-gradient(45% 45% at 50% 45%, rgba(201,200,207,0.10) 0%, transparent 70%)",
        }}
      />

      <div className="relative flex flex-col items-center">
        <Link href="/" className="mb-10 inline-flex" aria-label={PLATFORM.name}>
          <img src={PLATFORM.logo} alt={PLATFORM.name} className="h-6 w-auto invert" />
        </Link>

        <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-accent">
          <Scissors className="h-7 w-7" />
        </span>

        <p className="eyebrow mt-8 text-faint">Error 404</p>
        <h1 className="display mt-3 text-4xl text-ink sm:text-5xl">
          Este turnero no existe todavía
        </h1>
        <p className="mt-4 max-w-md text-balance text-base leading-relaxed text-muted">
          La página que buscás no está disponible. Puede que el link esté mal
          escrito, o que este nombre todavía esté libre para vos.
        </p>

        <div className="mt-9 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:items-center">
          <CtaLink href="/signup">Creá tu turnero</CtaLink>
          <Link
            href="/"
            className="pressable inline-flex items-center justify-center rounded-full border border-white/15 bg-white/[0.04] px-6 py-4 text-base font-medium text-ink hover:bg-white/[0.08]"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    </main>
  );
}

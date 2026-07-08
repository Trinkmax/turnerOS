import Link from "next/link";
import { PLATFORM, platformWa, supportWaText } from "@/lib/platform";
import { WhatsApp, ArrowUpRight } from "@/components/icons";

export function MarketingFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-white/[0.06] bg-bg-2 px-5">
      <div className="mx-auto max-w-6xl py-14">
        <div className="flex flex-col gap-10 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-xs">
            <img
              src={PLATFORM.logo}
              alt={PLATFORM.name}
              className="h-7 w-auto invert"
            />
            <p className="mt-5 text-sm leading-relaxed text-muted">
              El turnero de tu barbería. Tu marca, tus turnos y tu link propio en{" "}
              {PLATFORM.domain}.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <span className="eyebrow text-faint">Producto</span>
            <Link
              href="/signup"
              className="text-sm text-muted transition-colors hover:text-ink"
            >
              Crear cuenta
            </Link>
            <Link
              href="/login"
              className="text-sm text-muted transition-colors hover:text-ink"
            >
              Ingresar
            </Link>
            <a
              href={platformWa(supportWaText())}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-ink"
            >
              <WhatsApp className="h-4 w-4 text-accent" />
              Soporte por WhatsApp
            </a>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center gap-4 border-t border-white/[0.06] pt-6 text-xs text-faint sm:flex-row sm:justify-between">
          <p>
            © {year} {PLATFORM.name}
          </p>
          <a
            href={PLATFORM.madeByUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1.5 transition-colors hover:text-muted"
          >
            <span>Hecho por studiOS</span>
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 ease-[var(--ease-out)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </a>
        </div>
      </div>
    </footer>
  );
}

import Link from "next/link";
import { mapsHref, waHref } from "@/lib/format";
import { PLATFORM } from "@/lib/platform";
import { Instagram, MapPin, WhatsApp } from "@/components/icons";

export type FooterTenant = {
  studio_name: string;
  barber_name: string;
  city: string;
  address_line: string;
  maps_query: string;
  instagram: string;
  whatsapp: string;
  logo_url: string | null;
};

export function PublicFooter({ tenant }: { tenant: FooterTenant }) {
  const year = new Date().getFullYear();
  const where = [tenant.address_line, tenant.city].filter(Boolean).join(", ");
  const ig = tenant.instagram.replace(/^@/, "");

  return (
    <footer className="border-t border-white/[0.06] bg-bg-2">
      <div className="mx-auto max-w-6xl px-6 py-14">
        <div className="flex flex-col items-start justify-between gap-10 sm:flex-row">
          <div className="max-w-xs">
            {tenant.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={tenant.logo_url}
                alt={tenant.studio_name || tenant.barber_name}
                className="h-8 w-auto max-w-[12rem] object-contain"
              />
            ) : (
              <p className="display text-2xl text-ink">
                {tenant.studio_name || tenant.barber_name}
              </p>
            )}
            <p className="mt-5 text-sm leading-relaxed text-muted">
              {tenant.barber_name}
              {tenant.city ? ` · Barbero en ${tenant.city}.` : "."} Cortes con
              identidad, turnos sin vueltas.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <span className="mb-1 text-xs uppercase tracking-[0.15em] text-faint">
              Contacto
            </span>
            {where &&
              (tenant.maps_query ? (
                <a
                  href={mapsHref(tenant.maps_query)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-ink"
                >
                  <MapPin className="h-4 w-4 text-accent" />
                  {where}
                </a>
              ) : (
                <span className="inline-flex items-center gap-2 text-sm text-muted">
                  <MapPin className="h-4 w-4 text-accent" />
                  {where}
                </span>
              ))}
            {tenant.whatsapp && (
              <a
                href={waHref(tenant.whatsapp, `Hola ${tenant.barber_name}!`)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-ink"
              >
                <WhatsApp className="h-4 w-4 text-accent" />
                Escribime por WhatsApp
              </a>
            )}
            {ig && (
              <a
                href={`https://instagram.com/${ig}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-ink"
              >
                <Instagram className="h-4 w-4 text-accent" />@{ig}
              </a>
            )}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center gap-4 border-t border-white/[0.06] pt-6 text-xs text-faint sm:flex-row sm:justify-between">
          <p>
            © {year} {tenant.barber_name}
          </p>
          <Link
            href="/"
            className="group inline-flex items-center gap-1.5 transition-colors hover:text-muted"
          >
            <span>Hecho con</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={PLATFORM.logo}
              alt={PLATFORM.name}
              className="h-3.5 w-auto opacity-70 invert transition-opacity group-hover:opacity-100"
            />
          </Link>
          <Link href="/login" className="transition-colors hover:text-muted">
            Acceso barbero
          </Link>
        </div>
      </div>
    </footer>
  );
}

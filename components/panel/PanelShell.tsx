"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { createClient } from "@/lib/supabase/client";
import { PLATFORM } from "@/lib/platform";
import type { GalleryRow, ServiceRow, TenantRow } from "@/lib/types";
import { ArrowUpRight, Eye } from "@/components/icons";
import { signOut } from "@/app/panel/actions";
import { TurnosTab } from "./TurnosTab";
import { ServiciosTab } from "./ServiciosTab";
import { HorariosTab } from "./HorariosTab";
import { MarcaTab } from "./MarcaTab";
import { PanelTour } from "./PanelTour";

type Tab = "turnos" | "servicios" | "horarios" | "marca";

const TABS: { id: Tab; label: string }[] = [
  { id: "turnos", label: "Turnos" },
  { id: "servicios", label: "Servicios" },
  { id: "horarios", label: "Horarios" },
  { id: "marca", label: "Marca" },
];

export function PanelShell({
  tenant,
  services,
  gallery,
}: {
  tenant: TenantRow;
  services: ServiceRow[];
  gallery: GalleryRow[];
}) {
  const supabase = useMemo(() => createClient(), []);
  const [tab, setTab] = useState<Tab>("turnos");
  const [live, setLive] = useState(false);

  const isActive = tenant.status === "active";
  const displayName = tenant.studio_name || tenant.barber_name || tenant.slug;
  const firstName = (tenant.barber_name || "").trim().split(/\s+/)[0];

  return (
    <div className="mx-auto min-h-[100dvh] max-w-2xl px-4 pb-28">
      {/* Top bar */}
      <header className="sticky top-0 z-30 -mx-4 mb-4 border-b border-white/[0.06] bg-bg/85 px-4 py-3 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {tenant.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={tenant.logo_url}
                alt={displayName}
                className="h-7 w-auto max-w-[8rem] object-contain"
              />
            ) : (
              <span className="display truncate text-lg text-ink">
                {displayName}
              </span>
            )}
            <span
              className={cn(
                "hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.65rem] font-medium sm:flex",
                live ? "border-white/20 text-accent" : "border-white/10 text-faint",
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  live ? "bg-accent live-dot" : "bg-faint",
                )}
              />
              {live ? "En vivo" : "Conectando"}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <a
              href={`/${tenant.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              data-tour="ver-turnero"
              className="pressable group inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs font-medium text-muted hover:text-ink"
            >
              <Eye className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Ver mi turnero</span>
              <ArrowUpRight className="h-3 w-3 transition-transform duration-300 ease-[var(--ease-out)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
            <form action={signOut}>
              <button className="pressable rounded-full border border-white/10 px-3 py-1.5 text-xs font-medium text-muted hover:text-ink">
                Salir
              </button>
            </form>
          </div>
        </div>

        {/* Tabs */}
        <div className="no-scrollbar mt-3 flex gap-1 overflow-x-auto rounded-full border border-white/[0.07] bg-white/[0.02] p-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              data-tour={`tab-${t.id}`}
              onClick={() => setTab(t.id)}
              className={cn(
                "pressable flex-1 whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium transition-colors",
                tab === t.id ? "bg-ink text-bg" : "text-muted hover:text-ink",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      {/* Status banner */}
      {!isActive && (
        <a
          href="/pago"
          data-tour="activar"
          className="pressable mb-5 flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/[0.04] p-4 hover:border-white/25"
        >
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink">
              {tenant.status === "suspended"
                ? "Tu turnero está pausado"
                : "Tu turnero está en «Próximamente»"}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              {tenant.status === "suspended"
                ? "Regularizá el pago para volver a recibir turnos."
                : `Activalo enviando el comprobante de pago ($${PLATFORM.priceARS.toLocaleString("es-AR")}/mes).`}
            </p>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-bg">
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </a>
      )}

      {/* Active tab */}
      {tab === "turnos" && (
        <TurnosTab tenant={tenant} supabase={supabase} onLiveChange={setLive} />
      )}
      {tab === "servicios" && <ServiciosTab initialServices={services} />}
      {tab === "horarios" && <HorariosTab tenant={tenant} />}
      {tab === "marca" && (
        <MarcaTab tenant={tenant} initialGallery={gallery} supabase={supabase} />
      )}

      <PanelTour setTab={setTab} isActive={isActive} firstName={firstName} />
    </div>
  );
}

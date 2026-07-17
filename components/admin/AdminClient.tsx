"use client";

import { useMemo, useState, useTransition, type SVGProps } from "react";
import type { TenantRow } from "@/lib/types";
import { cn } from "@/lib/cn";
import { PLATFORM } from "@/lib/platform";
import {
  addDaysISO,
  mediumDate,
  todayISO,
  toWaDigits,
  waHref,
} from "@/lib/format";
import {
  activateTenant,
  deleteTenant,
  reactivateTenant,
  setPaidUntil,
  signOut,
  suspendTenant,
  type AdminActionResult,
} from "@/app/admin/actions";
import {
  ArrowUpRight,
  Check,
  Copy,
  LogOut,
  Spinner,
  Trash,
  WhatsApp,
  X,
} from "@/components/icons";

type Status = "pending" | "active" | "suspended";
type Filter = "all" | Status;

function SearchIcon(p: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...p}
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.4-3.4" />
    </svg>
  );
}

/** Whole days between two YYYY-MM-DD dates (to − from). */
function isoDiffDays(from: string, to: string): number {
  const [y1, m1, d1] = from.split("-").map(Number);
  const [y2, m2, d2] = to.split("-").map(Number);
  return Math.round(
    (Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000,
  );
}

const STATUS_META: Record<
  Status,
  { label: string; badge: string; dot: string; pulse?: boolean }
> = {
  pending: {
    label: "Pendiente",
    badge: "border-white/25 bg-white/[0.04] text-ink",
    dot: "bg-accent",
    pulse: true,
  },
  active: {
    label: "Activo",
    badge: "border-white/10 text-muted",
    dot: "bg-accent/70",
  },
  suspended: {
    label: "Suspendido",
    badge: "border-white/10 text-faint",
    dot: "bg-faint",
  },
};

export function AdminClient({ tenants }: { tenants: TenantRow[] }) {
  const today = todayISO();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const counts = useMemo(() => {
    const c = { pending: 0, active: 0, suspended: 0 };
    for (const t of tenants) {
      const s = t.status as Status;
      if (s in c) c[s] += 1;
    }
    return c;
  }, [tenants]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tenants
      .filter((t) => {
        if (filter !== "all" && t.status !== filter) return false;
        if (!q) return true;
        return [t.studio_name, t.barber_name, t.slug, t.whatsapp, t.city]
          .filter(Boolean)
          .some((v) => v.toLowerCase().includes(q));
      })
      .slice()
      .sort((a, b) => {
        // Surface pending (they're waiting on the operator) — otherwise keep
        // the server order (created_at desc). sort() is stable.
        const pa = a.status === "pending" ? 0 : 1;
        const pb = b.status === "pending" ? 0 : 1;
        return pa - pb;
      });
  }, [tenants, query, filter]);

  const tiles: { key: Filter; label: string; value: number; alert?: boolean }[] =
    [
      { key: "pending", label: "Pendientes", value: counts.pending, alert: counts.pending > 0 },
      { key: "active", label: "Activos", value: counts.active },
      { key: "suspended", label: "Suspendidos", value: counts.suspended },
    ];

  return (
    <div className="relative mx-auto min-h-[100dvh] max-w-3xl px-4 pb-24 pt-3">
      {/* soft top glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-64 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(201,200,207,0.06),transparent)]"
      />

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-30 -mx-4 mb-5 border-b border-white/[0.06] bg-bg/85 px-4 py-3 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="eyebrow text-faint">{PLATFORM.alias}</p>
            <h1 className="display mt-0.5 text-xl text-ink">Consola de operador</h1>
          </div>
          <form action={signOut}>
            <button
              type="submit"
              className="pressable inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs font-medium text-muted hover:text-ink"
            >
              <LogOut className="h-3.5 w-3.5" />
              Salir
            </button>
          </form>
        </div>
      </header>

      {/* ── Summary tiles (double as filters) ──────────────────────────── */}
      <div className="grid grid-cols-3 gap-2.5">
        {tiles.map((tile) => {
          const on = filter === tile.key;
          return (
            <button
              key={tile.key}
              onClick={() => setFilter(on ? "all" : tile.key)}
              className={cn(
                "pressable rounded-2xl border p-3.5 text-left transition-colors",
                on
                  ? "border-accent/60 bg-white/[0.05]"
                  : tile.alert
                    ? "border-white/20 bg-white/[0.03]"
                    : "border-white/[0.07] bg-white/[0.02] hover:border-white/20",
              )}
            >
              <div className="flex items-center gap-1.5">
                <span
                  className={cn(
                    "eyebrow text-[0.55rem]",
                    on ? "text-accent" : "text-faint",
                  )}
                >
                  {tile.label}
                </span>
                {tile.alert && (
                  <span className="live-dot h-1.5 w-1.5 rounded-full bg-accent" />
                )}
              </div>
              <p className="display mt-1.5 text-3xl text-ink">{tile.value}</p>
            </button>
          );
        })}
      </div>

      {/* ── Search ─────────────────────────────────────────────────────── */}
      <div className="mt-4 flex items-center gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.02] px-3.5 py-2.5">
        <SearchIcon className="h-4 w-4 shrink-0 text-faint" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por estudio, barbero, slug o WhatsApp…"
          className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-faint"
        />
        {query && (
          <button
            onClick={() => setQuery("")}
            aria-label="Limpiar búsqueda"
            className="pressable shrink-0 text-faint hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {(filter !== "all" || query) && (
        <div className="mt-3 flex items-center justify-between text-xs text-muted">
          <span>
            {list.length} {list.length === 1 ? "resultado" : "resultados"}
          </span>
          <button
            onClick={() => {
              setFilter("all");
              setQuery("");
            }}
            className="pressable font-medium text-faint hover:text-ink"
          >
            Ver todos
          </button>
        </div>
      )}

      {/* ── Tenant list ────────────────────────────────────────────────── */}
      <div className="mt-4 flex flex-col gap-3">
        {list.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center text-sm text-faint">
            {tenants.length === 0
              ? "Todavía no hay barberías registradas."
              : "No hay barberías que coincidan con la búsqueda."}
          </div>
        ) : (
          list.map((t) => <TenantCard key={t.id} t={t} today={today} />)
        )}
      </div>
    </div>
  );
}

/* ── Tenant card ──────────────────────────────────────────────────────── */
function TenantCard({ t, today }: { t: TenantRow; today: string }) {
  const status = t.status as Status;
  const meta = STATUS_META[status] ?? STATUS_META.suspended;
  const isPending = status === "pending";

  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [date, setDate] = useState(t.paid_until ?? addDaysISO(today, 30));

  const publicUrl = `https://${PLATFORM.domain}/${t.slug}`;
  const waNum = toWaDigits(t.whatsapp);
  const firstName = (t.barber_name || "").trim().split(/\s+/)[0] || "";
  const waMsg = `¡Hola ${firstName}! Soy de ${PLATFORM.alias} (${PLATFORM.name}) 👋`;

  function run(action: () => Promise<AdminActionResult>, onDone?: () => void) {
    setErr(null);
    start(async () => {
      const res = await action();
      if (res.ok) {
        onDone?.();
      } else {
        setErr(res.error);
      }
    });
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable — ignore */
    }
  }

  // paid_until read-out
  let paidLabel = "Sin fecha de pago";
  let paidTone = "text-faint";
  if (t.paid_until) {
    const days = isoDiffDays(today, t.paid_until);
    if (days < 0) {
      paidLabel = `Venció el ${mediumDate(t.paid_until)}`;
      paidTone = "text-accent";
    } else if (days === 0) {
      paidLabel = "Vence hoy";
      paidTone = "text-accent";
    } else {
      paidLabel = `Paga hasta ${mediumDate(t.paid_until)} · ${days} ${days === 1 ? "día" : "días"}`;
      paidTone = days <= 5 ? "text-ink" : "text-muted";
    }
  }

  return (
    <div
      className={cn(
        "rounded-[1.5rem] border p-4 transition-opacity",
        isPending
          ? "border-white/20 bg-white/[0.045] shadow-[0_0_0_1px_rgba(201,200,207,0.06)]"
          : "border-white/[0.08] bg-white/[0.02]",
        pending && "opacity-60",
      )}
    >
      {/* top row: identity + status */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="truncate font-semibold text-ink">{t.studio_name || "Sin nombre"}</h2>
            <StatusBadge status={status} meta={meta} />
          </div>
          <p className="mt-0.5 truncate text-sm text-muted">
            {t.barber_name || "—"}
            {t.city ? ` · ${t.city}` : ""}
          </p>
        </div>
      </div>

      {/* slug + link */}
      <div className="mt-3 flex items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-1 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2">
          <span className="shrink-0 text-xs text-faint">{PLATFORM.domain}/</span>
          <span className="truncate font-mono text-sm text-ink">{t.slug}</span>
        </div>
        <button
          onClick={copyLink}
          aria-label="Copiar link"
          className={cn(
            "pressable flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] text-muted hover:text-ink",
            copied && "text-accent",
          )}
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        </button>
        <a
          href={`/${t.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Abrir turnero"
          className="pressable flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] text-muted hover:text-ink"
        >
          <ArrowUpRight className="h-4 w-4" />
        </a>
      </div>

      {/* meta line */}
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <span className={paidTone}>{paidLabel}</span>
        <span className="text-faint">·</span>
        <span className="text-faint">Alta {mediumDate(t.created_at.slice(0, 10))}</span>
      </div>

      {err && (
        <p className="mt-3 rounded-lg border border-accent/30 bg-white/[0.03] px-3 py-2 text-xs text-accent">
          {err}
        </p>
      )}

      {/* ── Actions ──────────────────────────────────────────────────── */}
      <div className="mt-4 border-t border-white/[0.06] pt-3.5">
        {isPending ? (
          <PendingActions
            date={date}
            setDate={setDate}
            today={today}
            editing={editing}
            setEditing={setEditing}
            pending={pending}
            onActivate={(d) =>
              run(() => activateTenant(t.id, d), () => setEditing(false))
            }
          />
        ) : (
          <ActiveActions
            status={status}
            date={date}
            setDate={setDate}
            paidUntil={t.paid_until}
            today={today}
            editing={editing}
            setEditing={setEditing}
            confirming={confirming}
            setConfirming={setConfirming}
            pending={pending}
            onSave={(d) => run(() => setPaidUntil(t.id, d), () => setEditing(false))}
            onSuspend={() => run(() => suspendTenant(t.id), () => setConfirming(false))}
            onReactivate={() => run(() => reactivateTenant(t.id))}
          />
        )}

        {/* WhatsApp the barber */}
        {waNum && (
          <a
            href={waHref(waNum, waMsg)}
            target="_blank"
            rel="noopener noreferrer"
            className="pressable mt-2.5 flex items-center justify-center gap-2 rounded-xl border border-white/[0.08] py-2.5 text-sm font-medium text-accent hover:bg-white/[0.03]"
          >
            <WhatsApp className="h-4 w-4" />
            Escribir por WhatsApp
          </a>
        )}
      </div>

      {/* ── Eliminar — zona de peligro (irreversible) ────────────────── */}
      <div className="mt-3 border-t border-white/[0.05] pt-3">
        {confirmDelete ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-accent/30 bg-white/[0.03] px-3 py-2">
            <span className="min-w-0 text-xs text-muted">
              Eliminar{" "}
              <span className="font-medium text-ink">
                {t.studio_name || t.slug}
              </span>{" "}
              y su cuenta. No se puede deshacer.
            </span>
            <span className="flex shrink-0 items-center gap-2 text-xs">
              <button
                disabled={pending}
                onClick={() => run(() => deleteTenant(t.id))}
                className="pressable font-semibold text-accent disabled:opacity-50"
              >
                {pending ? "Eliminando…" : "Eliminar"}
              </button>
              <span className="text-faint">/</span>
              <button
                onClick={() => setConfirmDelete(false)}
                className="pressable font-medium text-muted hover:text-ink"
              >
                Cancelar
              </button>
            </span>
          </div>
        ) : (
          <button
            onClick={() => setConfirmDelete(true)}
            className="pressable inline-flex items-center gap-1.5 text-xs font-medium text-faint hover:text-accent"
          >
            <Trash className="h-3.5 w-3.5" />
            {isPending ? "Eliminar solicitud" : "Eliminar cuenta"}
          </button>
        )}
      </div>
    </div>
  );
}

/* ── Pending: the 5-second activation ─────────────────────────────────── */
function PendingActions({
  date,
  setDate,
  today,
  editing,
  setEditing,
  pending,
  onActivate,
}: {
  date: string;
  setDate: (v: string) => void;
  today: string;
  editing: boolean;
  setEditing: (v: boolean) => void;
  pending: boolean;
  onActivate: (dateISO?: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2.5">
      <button
        disabled={pending}
        onClick={() => onActivate()}
        className="pressable flex items-center justify-center gap-2 rounded-xl bg-ink py-3 text-sm font-semibold text-bg disabled:opacity-50"
      >
        {pending ? <Spinner className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
        Activar · 30 días
      </button>

      {editing ? (
        <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.02] p-2">
          <input
            type="date"
            value={date}
            min={today}
            onChange={(e) => setDate(e.target.value)}
            className="w-full bg-transparent px-1.5 text-sm text-ink outline-none [color-scheme:dark]"
          />
          <button
            disabled={pending || !date}
            onClick={() => onActivate(date)}
            className="pressable shrink-0 rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-bg disabled:opacity-50"
          >
            Activar
          </button>
          <button
            onClick={() => setEditing(false)}
            aria-label="Cancelar"
            className="pressable shrink-0 rounded-lg border border-white/10 p-1.5 text-muted hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <button
          onClick={() => setEditing(true)}
          className="pressable self-start text-xs font-medium text-faint hover:text-ink"
        >
          Elegir otra fecha de vencimiento
        </button>
      )}
    </div>
  );
}

/* ── Active / suspended management ────────────────────────────────────── */
function ActiveActions({
  status,
  date,
  setDate,
  paidUntil,
  today,
  editing,
  setEditing,
  confirming,
  setConfirming,
  pending,
  onSave,
  onSuspend,
  onReactivate,
}: {
  status: Status;
  date: string;
  setDate: (v: string) => void;
  paidUntil: string | null;
  today: string;
  editing: boolean;
  setEditing: (v: boolean) => void;
  confirming: boolean;
  setConfirming: (v: boolean) => void;
  pending: boolean;
  onSave: (dateISO: string) => void;
  onSuspend: () => void;
  onReactivate: () => void;
}) {
  const openEditor = () => {
    setDate(paidUntil ?? addDaysISO(today, 30));
    setEditing(true);
  };

  return (
    <div className="flex flex-col gap-2.5">
      {editing ? (
        <div className="flex flex-col gap-2 rounded-xl border border-white/[0.08] bg-white/[0.02] p-2.5">
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={date}
              min={today}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-transparent px-1 text-sm text-ink outline-none [color-scheme:dark]"
            />
            <button
              disabled={pending || !date}
              onClick={() => onSave(date)}
              className="pressable shrink-0 rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-bg disabled:opacity-50"
            >
              Guardar
            </button>
            <button
              onClick={() => setEditing(false)}
              aria-label="Cancelar"
              className="pressable shrink-0 rounded-lg border border-white/10 p-1.5 text-muted hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <button
            disabled={pending}
            onClick={() => onSave(addDaysISO(paidUntil ?? today, 30))}
            className="pressable self-start text-xs font-medium text-faint hover:text-ink disabled:opacity-50"
          >
            + 30 días desde el vencimiento actual
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {status === "suspended" && (
            <button
              disabled={pending}
              onClick={onReactivate}
              className="pressable inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-bg disabled:opacity-50"
            >
              {pending ? <Spinner className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              Reactivar
            </button>
          )}

          <button
            onClick={openEditor}
            className="pressable inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-muted hover:text-ink"
          >
            Vencimiento
          </button>

          {status === "active" &&
            (confirming ? (
              <span className="inline-flex items-center gap-2 rounded-xl border border-accent/30 bg-white/[0.03] px-3 py-2 text-xs">
                <span className="text-muted">¿Suspender?</span>
                <button
                  disabled={pending}
                  onClick={onSuspend}
                  className="pressable font-semibold text-accent disabled:opacity-50"
                >
                  Sí
                </button>
                <span className="text-faint">/</span>
                <button
                  onClick={() => setConfirming(false)}
                  className="pressable font-medium text-muted hover:text-ink"
                >
                  No
                </button>
              </span>
            ) : (
              <button
                onClick={() => setConfirming(true)}
                className="pressable inline-flex items-center gap-1.5 rounded-xl border border-white/20 px-4 py-2.5 text-sm font-medium text-accent hover:bg-white/[0.03]"
              >
                Suspender
              </button>
            ))}
        </div>
      )}
    </div>
  );
}

function StatusBadge({
  status,
  meta,
}: {
  status: Status;
  meta: (typeof STATUS_META)[Status];
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[0.6rem] font-medium",
        meta.badge,
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          meta.dot,
          meta.pulse && "live-dot",
        )}
      />
      {meta.label}
      <span className="sr-only"> ({status})</span>
    </span>
  );
}

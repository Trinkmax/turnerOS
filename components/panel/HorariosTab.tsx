"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { DEFAULT_HOURS, generateDaySlots } from "@/lib/slots";
import { prettyTime } from "@/lib/format";
import {
  WEEKDAY_LABELS,
  type DayHours,
  type Hours,
  type TenantRow,
} from "@/lib/types";
import { Check, Clock, Plus, Spinner, Trash } from "@/components/icons";
import { updateBookingWindow, updateHours } from "@/app/panel/actions";

const INTERVALS = [15, 20, 30, 45, 60];
// Monday-first display order (keys are 0=Sun … 6=Sat).
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

function normalize(raw: unknown): Hours {
  const src = (raw ?? {}) as Partial<Hours>;
  const out: Hours = {};
  for (let d = 0; d < 7; d++) {
    const key = String(d);
    const day = src[key];
    out[key] =
      day && typeof day === "object"
        ? {
            open: Boolean(day.open),
            interval: day.interval || 30,
            ranges:
              Array.isArray(day.ranges) && day.ranges.length > 0
                ? day.ranges.map((r) => ({ from: r.from, to: r.to }))
                : [{ from: "09:00", to: "13:00" }],
          }
        : DEFAULT_HOURS[key];
  }
  return out;
}

export function HorariosTab({ tenant }: { tenant: TenantRow }) {
  const initialHours = useMemo(() => normalize(tenant.hours), [tenant.hours]);
  const [hours, setHours] = useState<Hours>(initialHours);
  const [windowDays, setWindowDays] = useState<number>(
    tenant.booking_window_days || 14,
  );
  // Baseline updated on successful save so the "guardado" state can show.
  const [baseHours, setBaseHours] = useState<Hours>(initialHours);
  const [baseWindow, setBaseWindow] = useState<number>(
    tenant.booking_window_days || 14,
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const dirty =
    JSON.stringify(hours) !== JSON.stringify(baseHours) ||
    windowDays !== baseWindow;

  function patchDay(key: string, patch: Partial<DayHours>) {
    setHours((prev) => ({ ...prev, [key]: { ...prev[key], ...patch } }));
    setSaved(false);
  }

  function setRange(
    key: string,
    idx: number,
    field: "from" | "to",
    value: string,
  ) {
    setHours((prev) => {
      const ranges = prev[key].ranges.map((r, i) =>
        i === idx ? { ...r, [field]: value } : r,
      );
      return { ...prev, [key]: { ...prev[key], ranges } };
    });
    setSaved(false);
  }

  function addRange(key: string) {
    setHours((prev) => {
      if (prev[key].ranges.length >= 2) return prev;
      const ranges = [...prev[key].ranges, { from: "16:00", to: "20:00" }];
      return { ...prev, [key]: { ...prev[key], ranges } };
    });
    setSaved(false);
  }

  function removeRange(key: string, idx: number) {
    setHours((prev) => {
      const ranges = prev[key].ranges.filter((_, i) => i !== idx);
      return {
        ...prev,
        [key]: {
          ...prev[key],
          ranges: ranges.length ? ranges : [{ from: "09:00", to: "13:00" }],
        },
      };
    });
    setSaved(false);
  }

  async function save() {
    setSaving(true);
    await Promise.all([updateHours(hours), updateBookingWindow(windowDays)]);
    setBaseHours(hours);
    setBaseWindow(windowDays);
    setSaving(false);
    setSaved(true);
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs leading-relaxed text-muted">
        Definí qué días abrís, en qué franjas y cada cuánto das turnos. Abajo de
        cada día ves exactamente los horarios que van a poder reservar tus
        clientes.
      </p>

      {/* Booking window */}
      <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink">Ventana de reserva</p>
            <p className="mt-0.5 text-xs text-muted">
              Cuántos días hacia adelante se puede reservar.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={90}
              value={windowDays}
              onChange={(e) => {
                setWindowDays(Number(e.target.value));
                setSaved(false);
              }}
              className="w-20 rounded-xl border border-white/[0.08] bg-white/[0.02] px-3 py-2 text-center text-sm text-ink outline-none focus:border-white/30"
            />
            <span className="text-xs text-faint">días</span>
          </div>
        </div>
      </div>

      {/* Weekday cards */}
      {DAY_ORDER.map((d) => {
        const key = String(d);
        const day = hours[key];
        return (
          <DayCard
            key={key}
            label={WEEKDAY_LABELS[d]}
            day={day}
            onToggle={() => patchDay(key, { open: !day.open })}
            onInterval={(interval) => patchDay(key, { interval })}
            onSetRange={(idx, field, value) => setRange(key, idx, field, value)}
            onAddRange={() => addRange(key)}
            onRemoveRange={(idx) => removeRange(key, idx)}
          />
        );
      })}

      {/* Sticky save bar */}
      <div className="sticky bottom-4 z-20 mt-1">
        <button
          onClick={save}
          disabled={!dirty || saving}
          className={cn(
            "pressable flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-semibold shadow-[0_20px_60px_-20px_rgba(0,0,0,0.9)] transition-opacity",
            saved && !dirty
              ? "border border-white/20 bg-white/[0.06] text-accent"
              : "bg-ink text-bg",
            !dirty && !saved && "opacity-40",
          )}
        >
          {saving ? (
            <>
              <Spinner className="h-4 w-4 animate-spin" />
              Guardando…
            </>
          ) : saved && !dirty ? (
            <>
              <Check className="h-4 w-4" />
              Horarios guardados
            </>
          ) : (
            "Guardar horarios"
          )}
        </button>
      </div>
    </div>
  );
}

/* ── Day card ─────────────────────────────────────────────────────────────── */
function DayCard({
  label,
  day,
  onToggle,
  onInterval,
  onSetRange,
  onAddRange,
  onRemoveRange,
}: {
  label: string;
  day: DayHours;
  onToggle: () => void;
  onInterval: (interval: number) => void;
  onSetRange: (idx: number, field: "from" | "to", value: string) => void;
  onAddRange: () => void;
  onRemoveRange: (idx: number) => void;
}) {
  const preview = generateDaySlots(day);

  return (
    <div
      className={cn(
        "rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 transition-opacity",
        !day.open && "opacity-70",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggle}
            role="switch"
            aria-checked={day.open}
            aria-label={day.open ? `Cerrar ${label}` : `Abrir ${label}`}
            className={cn(
              "pressable relative inline-flex h-6 w-11 shrink-0 items-center rounded-full px-0.5 transition-colors duration-200",
              day.open ? "bg-ink" : "bg-white/15",
            )}
          >
            <span
              className={cn(
                "h-5 w-5 rounded-full transition-transform duration-200 ease-[var(--ease-out)]",
                day.open ? "translate-x-5 bg-bg" : "translate-x-0 bg-white/70",
              )}
            />
          </button>
          <span className="text-sm font-semibold text-ink">{label}</span>
        </div>
        {day.open ? (
          <div className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.02] px-2.5 py-1.5">
            <Clock className="h-3.5 w-3.5 text-faint" />
            <select
              value={day.interval}
              onChange={(e) => onInterval(Number(e.target.value))}
              className="bg-transparent text-xs text-ink outline-none [&>option]:bg-surface"
              aria-label={`Intervalo ${label}`}
            >
              {INTERVALS.map((i) => (
                <option key={i} value={i}>
                  cada {i}′
                </option>
              ))}
            </select>
          </div>
        ) : (
          <span className="text-xs text-faint">Cerrado</span>
        )}
      </div>

      {day.open && (
        <div className="mt-3.5 flex flex-col gap-2">
          {day.ranges.map((r, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="time"
                value={r.from}
                onChange={(e) => onSetRange(idx, "from", e.target.value)}
                className="flex-1 rounded-xl border border-white/[0.08] bg-white/[0.02] px-3 py-2 text-sm text-ink outline-none focus:border-white/30"
                aria-label={`Desde ${label}`}
              />
              <span className="text-xs text-faint">a</span>
              <input
                type="time"
                value={r.to}
                onChange={(e) => onSetRange(idx, "to", e.target.value)}
                className="flex-1 rounded-xl border border-white/[0.08] bg-white/[0.02] px-3 py-2 text-sm text-ink outline-none focus:border-white/30"
                aria-label={`Hasta ${label}`}
              />
              {day.ranges.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemoveRange(idx)}
                  className="pressable flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 text-faint hover:border-white/20 hover:text-ink"
                  aria-label="Quitar franja"
                >
                  <Trash className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}

          {day.ranges.length < 2 && (
            <button
              type="button"
              onClick={onAddRange}
              className="pressable inline-flex items-center gap-1.5 self-start rounded-full border border-dashed border-white/12 px-3 py-1.5 text-xs font-medium text-muted hover:border-white/25 hover:text-ink"
            >
              <Plus className="h-3.5 w-3.5" />
              Agregar franja (ej. tarde)
            </button>
          )}

          {/* Live preview */}
          <div className="mt-1.5 rounded-xl border border-white/[0.05] bg-white/[0.015] p-3">
            <p className="mb-2 text-[0.65rem] uppercase tracking-[0.18em] text-faint">
              Turnos que verán tus clientes
            </p>
            {preview.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {preview.map((s) => (
                  <span
                    key={s}
                    className="rounded-md bg-white/[0.05] px-2 py-1 text-[0.7rem] font-medium text-ink/90"
                  >
                    {prettyTime(s)}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-faint">
                Sin turnos: revisá que la hora de fin sea mayor que la de inicio.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

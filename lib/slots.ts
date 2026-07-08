// ─────────────────────────────────────────────────────────────────────────────
// Generación de turnos a partir de la config de horarios del barbero.
// ⚠️  Debe reflejar EXACTAMENTE public._day_slots() en la DB (0003_rpcs.sql):
//     por cada rango, arrancar en `from` y sumar `interval` minutos mientras < `to`.
// ─────────────────────────────────────────────────────────────────────────────

import type { DayHours, Hours } from "./types";
import { weekdayOf } from "./format";

const toMin = (hhmm: string): number => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
const pad = (n: number) => String(n).padStart(2, "0");
const fromMin = (min: number) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;

/** Slots (HH:MM) de un día según su config. Ordenados y sin duplicados. */
export function generateDaySlots(day: DayHours | undefined | null): string[] {
  if (!day || !day.open) return [];
  const interval = Math.max(day.interval || 30, 5);
  const set = new Set<string>();
  for (const r of day.ranges || []) {
    const from = toMin(r.from);
    const to = toMin(r.to);
    if (!Number.isFinite(from) || !Number.isFinite(to) || from >= to) continue;
    for (let t = from; t < to; t += interval) set.add(fromMin(t));
  }
  return [...set].sort();
}

/** Slots para una fecha YYYY-MM-DD según la config semanal. */
export function slotsForDate(hours: Hours, iso: string): string[] {
  const dow = weekdayOf(iso);
  return generateDaySlots(hours[String(dow)]);
}

/** Config de un día de la semana (0=Dom … 6=Sáb), con default seguro. */
export function dayConfig(hours: Hours, weekday: number): DayHours {
  return (
    hours[String(weekday)] ?? { open: false, interval: 30, ranges: [] }
  );
}

/** Días de la semana que abren (0=Dom … 6=Sáb). */
export function openWeekdays(hours: Hours): number[] {
  const out: number[] = [];
  for (let d = 0; d < 7; d++) {
    if (generateDaySlots(hours[String(d)]).length > 0) out.push(d);
  }
  return out;
}

/** Agrupa slots por franja (Mañana < 12, Tarde 12–18, Noche ≥ 19). */
export function groupSlots(slots: string[]): { label: string; slots: string[] }[] {
  const groups: Record<string, string[]> = { Mañana: [], Tarde: [], Noche: [] };
  for (const s of slots) {
    const h = Number(s.split(":")[0]);
    if (h < 12) groups["Mañana"].push(s);
    else if (h < 19) groups["Tarde"].push(s);
    else groups["Noche"].push(s);
  }
  return (["Mañana", "Tarde", "Noche"] as const)
    .map((label) => ({ label, slots: groups[label] }))
    .filter((g) => g.slots.length > 0);
}

/** Default para barberos nuevos (Lun–Vie 09–13 y 16–20, Sáb 09–13, Dom cerrado). */
export const DEFAULT_HOURS: Hours = {
  "0": { open: false, interval: 30, ranges: [] },
  "1": { open: true, interval: 30, ranges: [{ from: "09:00", to: "13:00" }, { from: "16:00", to: "20:00" }] },
  "2": { open: true, interval: 30, ranges: [{ from: "09:00", to: "13:00" }, { from: "16:00", to: "20:00" }] },
  "3": { open: true, interval: 30, ranges: [{ from: "09:00", to: "13:00" }, { from: "16:00", to: "20:00" }] },
  "4": { open: true, interval: 30, ranges: [{ from: "09:00", to: "13:00" }, { from: "16:00", to: "20:00" }] },
  "5": { open: true, interval: 30, ranges: [{ from: "09:00", to: "13:00" }, { from: "16:00", to: "20:00" }] },
  "6": { open: true, interval: 30, ranges: [{ from: "09:00", to: "13:00" }] },
};

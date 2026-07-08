"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cn } from "@/lib/cn";
import type { Database } from "@/lib/database.types";
import {
  addDaysISO,
  dayNum,
  hhmm,
  longDate,
  nowHHMM,
  prettyTime,
  todayISO,
  toWaDigits,
  waHref,
  weekdayShort,
} from "@/lib/format";
import { slotsForDate } from "@/lib/slots";
import type { Appointment, BlockedSlot, Hours, TenantRow } from "@/lib/types";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Phone,
  Scissors,
  WhatsApp,
} from "@/components/icons";
import {
  blockSlot,
  setAppointmentStatus,
  setDayClosed,
  unblockSlot,
} from "@/app/panel/actions";

type SB = SupabaseClient<Database>;

export function TurnosTab({
  tenant,
  supabase,
  onLiveChange,
}: {
  tenant: TenantRow;
  supabase: SB;
  onLiveChange: (live: boolean) => void;
}) {
  const tz = tenant.timezone || "America/Argentina/Cordoba";
  const hours = tenant.hours as unknown as Hours;
  const today = useMemo(() => todayISO(tz), [tz]);

  const [date, setDate] = useState(today);
  const [appts, setAppts] = useState<Appointment[]>([]);
  const [blocks, setBlocks] = useState<BlockedSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const dateRef = useRef(date);
  dateRef.current = date;

  const fetchDay = useCallback(
    async (d: string) => {
      setLoading(true);
      const [a, b] = await Promise.all([
        supabase
          .from("appointments")
          .select("*")
          .eq("tenant_id", tenant.id)
          .eq("appointment_date", d)
          .order("appointment_time"),
        supabase
          .from("blocked_slots")
          .select("*")
          .eq("tenant_id", tenant.id)
          .eq("block_date", d),
      ]);
      setAppts((a.data as Appointment[] | null) ?? []);
      setBlocks((b.data as BlockedSlot[] | null) ?? []);
      setLoading(false);
    },
    [supabase, tenant.id],
  );

  useEffect(() => {
    fetchDay(date);
  }, [date, fetchDay]);

  // Realtime: refetch the visible day whenever anything changes (RLS-scoped).
  useEffect(() => {
    const channel = supabase
      .channel(`panel-${tenant.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "appointments" },
        () => fetchDay(dateRef.current),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "blocked_slots" },
        () => fetchDay(dateRef.current),
      )
      .subscribe((status) => onLiveChange(status === "SUBSCRIBED"));
    return () => {
      onLiveChange(false);
      supabase.removeChannel(channel);
    };
  }, [supabase, tenant.id, fetchDay, onLiveChange]);

  const dayClosed = blocks.some((b) => b.block_time === null);
  const activeAppts = appts.filter((a) => a.status !== "cancelled");
  const bookedCount = activeAppts.length;

  const panelDays = useMemo(
    () => Array.from({ length: 14 }, (_, i) => addDaysISO(today, i)),
    [today],
  );

  // Slots to display: the day's generated slots, plus any slot that already has
  // an appointment or a specific block (so nothing is ever hidden).
  const slots = useMemo(() => {
    const set = new Set<string>(slotsForDate(hours, date));
    for (const a of appts) if (a.status !== "cancelled") set.add(hhmm(a.appointment_time));
    for (const b of blocks) if (b.block_time) set.add(hhmm(b.block_time));
    return [...set].sort();
  }, [hours, date, appts, blocks]);

  const now = nowHHMM(tz);

  async function act(id: string, fn: () => Promise<unknown>) {
    setBusy(id);
    await fn();
    await fetchDay(dateRef.current);
    setBusy(null);
  }

  return (
    <div>
      {/* Day quick-nav */}
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {panelDays.map((d) => {
          const active = date === d;
          return (
            <button
              key={d}
              onClick={() => setDate(d)}
              className={cn(
                "pressable flex h-16 w-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl border",
                active
                  ? "border-accent bg-accent text-bg"
                  : "border-white/[0.07] bg-white/[0.02] text-ink hover:border-white/20",
              )}
            >
              <span
                className={cn(
                  "text-[0.6rem] uppercase",
                  active ? "text-bg/70" : "text-faint",
                )}
              >
                {d === today ? "Hoy" : weekdayShort(d)}
              </span>
              <span className="font-display text-xl leading-none">
                {dayNum(d)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Day header */}
      <div className="mt-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setDate(addDaysISO(date, -1))}
            disabled={date <= today}
            className="pressable flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-muted enabled:hover:text-ink disabled:opacity-30"
            aria-label="Día anterior"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <p className="text-sm font-semibold text-ink">{longDate(date)}</p>
            <p className="text-xs text-muted">
              {dayClosed
                ? "Cerrado"
                : `${bookedCount} ${bookedCount === 1 ? "turno" : "turnos"}`}
            </p>
          </div>
          <button
            onClick={() => setDate(addDaysISO(date, 1))}
            className="pressable flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-muted hover:text-ink"
            aria-label="Día siguiente"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <button
          onClick={() => act("day-toggle", () => setDayClosed(date, !dayClosed))}
          className={cn(
            "pressable rounded-full border px-3 py-1.5 text-xs font-medium",
            dayClosed
              ? "border-white/30 bg-white/10 text-accent"
              : "border-white/10 text-muted hover:text-ink",
          )}
        >
          {dayClosed ? "Abrir el día" : "Cerrar el día"}
        </button>
      </div>

      {/* Slots */}
      <div className="mt-4 flex flex-col gap-2.5">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-20 animate-pulse rounded-2xl bg-white/[0.03]"
            />
          ))
        ) : slots.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] py-10 text-center">
            <p className="text-sm text-muted">
              {dayClosed
                ? "El día está cerrado."
                : "El estudio no abre este día."}
            </p>
            <p className="mt-1 text-xs text-faint">
              Configurá tus horarios en la pestaña «Horarios».
            </p>
          </div>
        ) : (
          slots.map((slot) => {
            const appt = activeAppts.find(
              (a) => hhmm(a.appointment_time) === slot,
            );
            const block = blocks.find(
              (b) => b.block_time && hhmm(b.block_time) === slot,
            );
            return (
              <SlotRow
                key={slot}
                slot={slot}
                appt={appt}
                blocked={Boolean(block) || dayClosed}
                dayClosed={dayClosed}
                busy={busy}
                date={date}
                studioName={tenant.studio_name || tenant.barber_name}
                isPast={date === today && slot < now}
                onAct={act}
              />
            );
          })
        )}
      </div>
    </div>
  );
}

/* ── Slot row ─────────────────────────────────────────────────────────────── */
function SlotRow({
  slot,
  appt,
  blocked,
  dayClosed,
  busy,
  date,
  studioName,
  isPast,
  onAct,
}: {
  slot: string;
  appt?: Appointment;
  blocked: boolean;
  dayClosed: boolean;
  busy: string | null;
  date: string;
  studioName: string;
  isPast: boolean;
  onAct: (id: string, fn: () => Promise<unknown>) => void;
}) {
  if (appt) {
    const isBusy = busy === appt.id;
    const waNum = toWaDigits(appt.client_phone);
    const waMsg = `Hola ${appt.client_name.split(" ")[0]}! Te escribo de ${studioName} por tu turno del ${longDate(
      appt.appointment_date,
    )} a las ${prettyTime(appt.appointment_time)} hs.`;

    return (
      <div
        className={cn(
          "rounded-2xl border p-4 transition-opacity",
          appt.status === "done" && "border-white/20 bg-white/[0.04]",
          appt.status === "no_show" && "border-white/10 bg-white/[0.02]",
          appt.status === "confirmed" && "border-white/[0.08] bg-white/[0.02]",
          isBusy && "opacity-50",
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex w-14 shrink-0 flex-col items-center rounded-xl border border-white/[0.06] bg-white/[0.02] py-1.5">
              <span className="font-display text-lg leading-none text-ink">
                {prettyTime(slot).split(":")[0]}
              </span>
              <span className="text-[0.6rem] text-faint">
                :{prettyTime(slot).split(":")[1]}
              </span>
            </div>
            <div className="min-w-0">
              <p className="flex items-center gap-2 font-semibold text-ink">
                <span className="truncate">{appt.client_name}</span>
                <StatusBadge status={appt.status} />
              </p>
              {appt.service_name && (
                <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
                  <Scissors className="h-3 w-3" />
                  {appt.service_name}
                </p>
              )}
              <p className="mt-0.5 text-xs text-faint">{appt.client_phone}</p>
            </div>
          </div>

          <div className="flex shrink-0 gap-1.5">
            <a
              href={`tel:${appt.client_phone.replace(/\s/g, "")}`}
              className="pressable flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-muted hover:text-ink"
              aria-label="Llamar"
            >
              <Phone className="h-4 w-4" />
            </a>
            {waNum && (
              <a
                href={waHref(waNum, waMsg)}
                target="_blank"
                rel="noopener noreferrer"
                className="pressable flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-accent hover:bg-white/[0.04]"
                aria-label="WhatsApp"
              >
                <WhatsApp className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {appt.status !== "done" && (
            <ActBtn
              onClick={() =>
                onAct(appt.id, () => setAppointmentStatus(appt.id, "done"))
              }
              tone="ok"
            >
              <Check className="h-3.5 w-3.5" /> Atendido
            </ActBtn>
          )}
          {appt.status !== "no_show" && (
            <ActBtn
              onClick={() =>
                onAct(appt.id, () => setAppointmentStatus(appt.id, "no_show"))
              }
            >
              No vino
            </ActBtn>
          )}
          {appt.status !== "confirmed" ? (
            <ActBtn
              onClick={() =>
                onAct(appt.id, () => setAppointmentStatus(appt.id, "confirmed"))
              }
            >
              Reactivar
            </ActBtn>
          ) : (
            <ActBtn
              onClick={() =>
                onAct(appt.id, () => setAppointmentStatus(appt.id, "cancelled"))
              }
              tone="danger"
            >
              Cancelar
            </ActBtn>
          )}
        </div>
      </div>
    );
  }

  // Blocked (specific slot or whole day)
  if (blocked) {
    return (
      <div className="flex items-center justify-between rounded-2xl border border-white/[0.05] bg-white/[0.01] px-4 py-3.5">
        <div className="flex items-center gap-3">
          <span className="w-14 text-center font-display text-lg text-faint">
            {prettyTime(slot)}
          </span>
          <span className="text-sm text-faint">Bloqueado</span>
        </div>
        {!dayClosed && (
          <button
            onClick={() => onAct(`unb-${slot}`, () => unblockSlot(date, slot))}
            className="pressable text-xs font-medium text-muted hover:text-ink"
          >
            Liberar
          </button>
        )}
      </div>
    );
  }

  // Free
  return (
    <div
      className={cn(
        "flex items-center justify-between rounded-2xl border border-dashed border-white/[0.07] px-4 py-3.5",
        isPast && "opacity-45",
      )}
    >
      <div className="flex items-center gap-3">
        <span className="w-14 text-center font-display text-lg text-ink/80">
          {prettyTime(slot)}
        </span>
        <span className="text-sm text-muted">{isPast ? "Pasó" : "Libre"}</span>
      </div>
      <button
        onClick={() => onAct(`b-${slot}`, () => blockSlot(date, slot))}
        className="pressable text-xs font-medium text-faint hover:text-ink"
      >
        Bloquear
      </button>
    </div>
  );
}

function StatusBadge({ status }: { status: Appointment["status"] }) {
  if (status === "confirmed") return null;
  const map = {
    done: { label: "Atendido", cls: "text-ink border-white/30" },
    no_show: { label: "No vino", cls: "text-muted border-white/20" },
    cancelled: { label: "Cancelado", cls: "text-faint border-white/10" },
  } as const;
  const m = map[status as keyof typeof map];
  if (!m) return null;
  return (
    <span
      className={cn(
        "shrink-0 rounded-full border px-2 py-0.5 text-[0.6rem] font-medium",
        m.cls,
      )}
    >
      {m.label}
    </span>
  );
}

function ActBtn({
  children,
  onClick,
  tone = "default",
}: {
  children: React.ReactNode;
  onClick: () => void;
  tone?: "default" | "ok" | "danger";
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "pressable inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium",
        tone === "ok" && "border-white/25 text-ink hover:bg-white/10",
        tone === "danger" && "border-white/20 text-accent hover:bg-white/10",
        tone === "default" &&
          "border-white/10 text-muted hover:border-white/20 hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

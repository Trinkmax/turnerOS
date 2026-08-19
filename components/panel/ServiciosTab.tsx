"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { price } from "@/lib/format";
import { SERVICE_LONG_MAX } from "@/lib/types";
import type { ServiceRow } from "@/lib/types";
import { AlignLeft, Clock, Plus, Scissors, Trash, X } from "@/components/icons";
import {
  createService,
  deleteService,
  updateService,
  type ServicePatch,
} from "@/app/panel/actions";

const DURATIONS = [15, 20, 25, 30, 40, 45, 60, 90];

export function ServiciosTab({
  initialServices,
}: {
  initialServices: ServiceRow[];
}) {
  const [services, setServices] = useState<ServiceRow[]>(initialServices);
  const [busy, setBusy] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  async function patchService(id: string, patch: ServicePatch) {
    setBusy(id);
    const res = await updateService(id, patch);
    if (res.ok) {
      setServices((prev) =>
        prev.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      );
    }
    setBusy(null);
    return res;
  }

  async function removeService(id: string) {
    setBusy(id);
    const res = await deleteService(id);
    if (res.ok) setServices((prev) => prev.filter((s) => s.id !== id));
    setBusy(null);
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs leading-relaxed text-muted">
        Cargá tus servicios con precio y duración. Si alguno necesita explicarse
        mejor, sumale una descripción detallada: el cliente la abre desde tu
        página sin perder el hilo de la reserva. Los cambios se ven al instante.
      </p>

      {services.length === 0 && !adding && (
        <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] py-10 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white/[0.05] text-accent">
            <Scissors className="h-5 w-5" />
          </span>
          <p className="mt-3 text-sm text-muted">Todavía no cargaste servicios.</p>
        </div>
      )}

      {services.map((s) => (
        <ServiceCard
          key={s.id}
          service={s}
          busy={busy === s.id}
          onPatch={(patch) => patchService(s.id, patch)}
          onDelete={() => removeService(s.id)}
        />
      ))}

      {adding ? (
        <AddServiceForm
          onCancel={() => setAdding(false)}
          onCreate={async (input) => {
            const res = await createService(input);
            if (res.ok) {
              setServices((prev) => [
                ...prev,
                {
                  id: res.id,
                  tenant_id: "",
                  name: input.name,
                  description: input.description ?? null,
                  description_long: input.description_long ?? null,
                  price_ars: input.price_ars ?? null,
                  duration_min: input.duration_min ?? 30,
                  sort_order: prev.length,
                  active: true,
                  created_at: new Date().toISOString(),
                },
              ]);
              setAdding(false);
            }
            return res;
          }}
        />
      ) : (
        <button
          onClick={() => setAdding(true)}
          className="pressable mt-1 inline-flex items-center justify-center gap-2 rounded-2xl border border-dashed border-white/12 py-4 text-sm font-medium text-muted hover:border-white/25 hover:text-ink"
        >
          <Plus className="h-4 w-4" />
          Agregar servicio
        </button>
      )}
    </div>
  );
}

/* ── Existing service card ────────────────────────────────────────────────── */
function ServiceCard({
  service,
  busy,
  onPatch,
  onDelete,
}: {
  service: ServiceRow;
  busy: boolean;
  onPatch: (patch: ServicePatch) => Promise<{ ok: boolean }>;
  onDelete: () => void;
}) {
  const [name, setName] = useState(service.name);
  const [description, setDescription] = useState(service.description ?? "");
  const [descriptionLong, setDescriptionLong] = useState(
    service.description_long ?? "",
  );
  const [priceStr, setPriceStr] = useState(
    service.price_ars != null ? String(service.price_ars) : "",
  );
  const [duration, setDuration] = useState(service.duration_min);
  const [confirmDel, setConfirmDel] = useState(false);

  const dirty =
    name.trim() !== service.name ||
    description.trim() !== (service.description ?? "") ||
    descriptionLong.trim() !== (service.description_long ?? "") ||
    priceStr !== (service.price_ars != null ? String(service.price_ars) : "") ||
    duration !== service.duration_min;

  async function save() {
    await onPatch({
      name: name.trim() || service.name,
      description: description.trim() || null,
      description_long: descriptionLong.trim() || null,
      price_ars: priceStr === "" ? null : Number(priceStr),
      duration_min: duration,
    });
  }

  return (
    <div
      className={cn(
        "rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 transition-opacity",
        !service.active && "opacity-60",
        busy && "opacity-50",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nombre del servicio"
          className="w-full min-w-0 bg-transparent text-base font-semibold text-ink outline-none placeholder:text-faint"
        />
        <Switch
          on={service.active}
          onToggle={() => onPatch({ active: !service.active })}
        />
      </div>

      <input
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Descripción corta (opcional)"
        className="mt-1 w-full bg-transparent text-xs text-muted outline-none placeholder:text-faint"
      />

      <LongDescriptionField value={descriptionLong} onChange={setDescriptionLong} />

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.02] px-3 py-2">
          <span className="text-sm text-faint">$</span>
          <input
            type="number"
            inputMode="numeric"
            value={priceStr}
            onChange={(e) => setPriceStr(e.target.value)}
            placeholder="Precio"
            className="w-full min-w-0 bg-transparent text-sm text-ink outline-none placeholder:text-faint"
          />
        </div>
        <div className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.02] px-3 py-2">
          <Clock className="h-3.5 w-3.5 text-faint" />
          <select
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            className="bg-transparent text-sm text-ink outline-none [&>option]:bg-surface"
          >
            {DURATIONS.map((d) => (
              <option key={d} value={d}>
                {d}′
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="text-xs text-muted">
          {priceStr !== "" ? price(Number(priceStr)) : "Sin precio"} · {duration}′
        </span>
        <div className="flex items-center gap-2">
          {confirmDel ? (
            <>
              <button
                onClick={() => setConfirmDel(false)}
                className="pressable rounded-xl border border-white/10 px-3 py-2 text-xs font-medium text-muted hover:text-ink"
              >
                No
              </button>
              <button
                onClick={onDelete}
                className="pressable rounded-xl border border-white/25 px-3 py-2 text-xs font-semibold text-accent hover:bg-white/10"
              >
                Eliminar
              </button>
            </>
          ) : (
            <button
              onClick={() => setConfirmDel(true)}
              className="pressable flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 text-faint hover:border-white/20 hover:text-ink"
              aria-label="Eliminar servicio"
            >
              <Trash className="h-4 w-4" />
            </button>
          )}
          <button
            disabled={!dirty || busy}
            onClick={save}
            className="pressable rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-bg disabled:opacity-40"
          >
            Guardar
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Add form ─────────────────────────────────────────────────────────────── */
function AddServiceForm({
  onCancel,
  onCreate,
}: {
  onCancel: () => void;
  onCreate: (input: {
    name: string;
    description?: string | null;
    description_long?: string | null;
    price_ars?: number | null;
    duration_min?: number;
  }) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [descriptionLong, setDescriptionLong] = useState("");
  const [priceStr, setPriceStr] = useState("");
  const [duration, setDuration] = useState(30);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!name.trim()) {
      setError("Poné un nombre.");
      return;
    }
    setSaving(true);
    setError(null);
    const res = await onCreate({
      name: name.trim(),
      description: description.trim() || null,
      description_long: descriptionLong.trim() || null,
      price_ars: priceStr === "" ? null : Number(priceStr),
      duration_min: duration,
    });
    setSaving(false);
    if (!res.ok) setError(res.error ?? "No se pudo crear.");
  }

  return (
    <div className="rounded-2xl border border-white/15 bg-white/[0.03] p-4">
      <p className="mb-3 text-sm font-semibold text-ink">Nuevo servicio</p>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Nombre (ej. Corte + barba)"
        autoFocus
        className="w-full rounded-xl border border-white/[0.08] bg-white/[0.02] px-3 py-2.5 text-sm text-ink outline-none placeholder:text-faint focus:border-white/30"
      />
      <input
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Descripción corta (opcional)"
        className="mt-2 w-full rounded-xl border border-white/[0.08] bg-white/[0.02] px-3 py-2.5 text-sm text-ink outline-none placeholder:text-faint focus:border-white/30"
      />

      <LongDescriptionField value={descriptionLong} onChange={setDescriptionLong} />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.02] px-3 py-2">
          <span className="text-sm text-faint">$</span>
          <input
            type="number"
            inputMode="numeric"
            value={priceStr}
            onChange={(e) => setPriceStr(e.target.value)}
            placeholder="Precio"
            className="w-full min-w-0 bg-transparent text-sm text-ink outline-none placeholder:text-faint"
          />
        </div>
        <div className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.02] px-3 py-2">
          <Clock className="h-3.5 w-3.5 text-faint" />
          <select
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            className="bg-transparent text-sm text-ink outline-none [&>option]:bg-surface"
          >
            {DURATIONS.map((d) => (
              <option key={d} value={d}>
                {d}′
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <p className="mt-2 text-xs text-accent">{error}</p>}

      <div className="mt-3 flex items-center gap-2">
        <button
          onClick={onCancel}
          className="pressable flex-1 rounded-xl border border-white/10 py-2.5 text-sm font-medium text-muted hover:text-ink"
        >
          Cancelar
        </button>
        <button
          onClick={submit}
          disabled={saving}
          className="pressable flex-1 rounded-xl bg-ink py-2.5 text-sm font-semibold text-bg disabled:opacity-50"
        >
          {saving ? "Creando…" : "Crear servicio"}
        </button>
      </div>
    </div>
  );
}

/* ── Descripción detallada (opcional) ─────────────────────────────────────────
   Plegada mientras esté vacía para no recargar el alta de un servicio simple;
   abierta sola cuando ya hay texto. El textarea crece con el contenido hasta un
   tope y recién ahí scrollea, así el barbero ve lo que escribe sin pelear con
   una caja de 3 líneas. */
function LongDescriptionField({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(value.trim().length > 0);
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 260)}px`;
  }, [value, open]);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="pressable mt-2 flex w-full items-center gap-2 rounded-xl border border-dashed border-white/10 px-3 py-2.5 text-left text-xs text-muted hover:border-white/25 hover:text-ink"
      >
        <AlignLeft className="h-3.5 w-3.5 shrink-0 text-faint" />
        <span className="min-w-0 flex-1">
          Agregar descripción detallada <span className="text-faint">· opcional</span>
        </span>
        <Plus className="h-3.5 w-3.5 shrink-0 text-faint" />
      </button>
    );
  }

  const left = SERVICE_LONG_MAX - value.length;

  return (
    <div className="mt-2 rounded-xl border border-white/[0.08] bg-white/[0.02] p-3">
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[0.65rem] font-medium uppercase tracking-[0.12em] text-faint">
          <AlignLeft className="h-3 w-3" />
          Descripción detallada
        </span>
        <button
          type="button"
          onClick={() => {
            onChange("");
            setOpen(false);
          }}
          className="pressable rounded-lg p-1 text-faint hover:text-ink"
          aria-label="Quitar descripción detallada"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <textarea
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value.slice(0, SERVICE_LONG_MAX))}
        rows={3}
        placeholder="Qué incluye, cómo es el proceso paso a paso, qué productos usás, cuánto dura cada parte, para quién es ideal…"
        className="w-full resize-none bg-transparent text-sm leading-relaxed text-ink outline-none placeholder:text-faint"
      />

      <div className="mt-1.5 flex items-end justify-between gap-3 text-[0.65rem] leading-snug">
        <span className="text-faint">
          El cliente la abre con “Ver detalle”, sin salir de la reserva.
        </span>
        <span
          className={cn(
            "shrink-0 tabular-nums",
            left < 150 ? "text-accent" : "text-faint",
          )}
        >
          {left}
        </span>
      </div>
    </div>
  );
}

/* ── Switch ───────────────────────────────────────────────────────────────── */
function Switch({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      role="switch"
      aria-checked={on}
      aria-label={on ? "Pausar servicio" : "Activar servicio"}
      className={cn(
        "pressable relative inline-flex h-6 w-11 shrink-0 items-center rounded-full px-0.5 transition-colors duration-200",
        on ? "bg-ink" : "bg-white/15",
      )}
    >
      <span
        className={cn(
          "h-5 w-5 rounded-full transition-transform duration-200 ease-[var(--ease-out)]",
          on ? "translate-x-5 bg-bg" : "translate-x-0 bg-white/70",
        )}
      />
    </button>
  );
}

"use server";

// ─────────────────────────────────────────────────────────────────────────────
// Acciones públicas del turnero de un barbero (/[slug]).
// Se llaman desde el BookingFlow (client) y hablan con las RPCs de Supabase.
// ─────────────────────────────────────────────────────────────────────────────

import { createClient } from "@/lib/supabase/server";
import type { Availability, BookingResult } from "@/lib/types";

const hhmm = (t: string) => t.slice(0, 5);

/** Disponibilidad de un día: { closed, slots, taken } con horarios en "HH:MM". */
export async function getAvailability(
  slug: string,
  dateISO: string,
): Promise<Availability> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_availability", {
    p_slug: slug,
    p_date: dateISO,
  });

  if (error || data == null) {
    return { closed: true, slots: [], taken: [] };
  }

  const raw = data as unknown as {
    closed?: boolean;
    slots?: string[];
    taken?: string[];
  };

  return {
    closed: !!raw.closed,
    slots: (raw.slots ?? []).map(hhmm),
    taken: (raw.taken ?? []).map(hhmm),
  };
}

/** Crea un turno. Valida liviano en el server antes de llamar a la RPC. */
export async function createBooking(
  slug: string,
  input: {
    name: string;
    phone: string;
    serviceId: string | null;
    date: string;
    time: string;
  },
): Promise<BookingResult> {
  const name = input.name.trim();
  const phone = input.phone.trim();

  if (name.length < 2) return { ok: false, error: "invalid_name" };
  if (phone.replace(/\D/g, "").length < 8) return { ok: false, error: "invalid_phone" };
  if (!input.date) return { ok: false, error: "past_date" };
  if (!input.time) return { ok: false, error: "invalid_time" };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_appointment", {
    p_slug: slug,
    p_name: name,
    p_phone: phone,
    // El servicio es opcional ("decidir en el local"); la RPC acepta null.
    p_service_id: input.serviceId as unknown as string,
    p_date: input.date,
    p_time: input.time,
  });

  if (error || data == null) {
    return { ok: false, error: "server_error" };
  }

  return data as unknown as BookingResult;
}

import type { Database } from "./database.types";

// ── Raw DB row types (panel / authenticated reads) ───────────────────────────
export type TenantRow = Database["public"]["Tables"]["tenants"]["Row"];
export type ServiceRow = Database["public"]["Tables"]["services"]["Row"];
export type AppointmentRow = Database["public"]["Tables"]["appointments"]["Row"];
export type BlockedSlotRow = Database["public"]["Tables"]["blocked_slots"]["Row"];
export type GalleryRow = Database["public"]["Tables"]["gallery"]["Row"];

// ── Booking / hours domain ───────────────────────────────────────────────────

/** One weekday's config. `ranges` are one or two open windows (e.g. mañana/tarde). */
export type DayHours = {
  open: boolean;
  interval: number; // minutes between slots
  ranges: { from: string; to: string }[]; // "HH:MM"
};

/** Keys "0" (Sunday) … "6" (Saturday). */
export type Hours = Record<string, DayHours>;

export const WEEKDAY_LABELS = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
] as const;

export const WEEKDAY_SHORT = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"] as const;

// ── Public-facing shapes (returned by get_public_tenant / used on /[slug]) ────

/** Tope de `services.description_long`. Espeja el check `services_description_long_len`
 *  de la DB (migración 0014) — si cambia uno, cambian los dos. */
export const SERVICE_LONG_MAX = 1500;

export type Service = {
  id: string;
  name: string;
  /** Gancho de una línea. Siempre visible en la lista. */
  description: string | null;
  /** Explicación completa, opcional. Se muestra bajo demanda (hoja de detalle). */
  description_long: string | null;
  price_ars: number | null;
  duration_min: number;
  sort_order: number;
  active: boolean;
};

export type GalleryItem = {
  id: string;
  type: "image" | "video";
  url: string;
  poster_url: string | null;
  portrait: boolean;
  sort_order: number;
};

/** The public branding + config the barber page renders from. */
export type PublicTenant = {
  id: string;
  slug: string;
  barber_name: string;
  studio_name: string;
  tagline: string;
  bio: string;
  accent_hex: string;
  whatsapp: string;
  instagram: string;
  address_line: string;
  city: string;
  maps_query: string;
  timezone: string;
  logo_url: string | null;
  hero_video_url: string | null;
  hero_poster_url: string | null;
  hero_position: string;
  booking_window_days: number;
  hours: Hours;
};

/** Full payload from get_public_tenant. */
export type PublicTenantResult =
  | { status: "active"; tenant: PublicTenant; services: Service[]; gallery: GalleryItem[] }
  | { status: "pending" | "suspended"; slug: string }
  | null;

// ── Appointments (panel) ─────────────────────────────────────────────────────
export type AppointmentStatus = "confirmed" | "cancelled" | "done" | "no_show";

export type Appointment = {
  id: string;
  tenant_id: string;
  client_name: string;
  client_phone: string;
  service_id: string | null;
  service_name: string | null;
  appointment_date: string; // YYYY-MM-DD
  appointment_time: string; // HH:MM:SS
  status: AppointmentStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type BlockedSlot = {
  id: string;
  tenant_id: string;
  block_date: string;
  block_time: string | null;
  reason: string | null;
  created_at: string;
};

// ── RPC results ──────────────────────────────────────────────────────────────
export type Availability = { closed: boolean; slots: string[]; taken: string[] };

export type BookingResult = { ok: true; id: string } | { ok: false; error: string };

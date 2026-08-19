"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMyTenant } from "@/lib/data";
import type { Json } from "@/lib/database.types";
import { SERVICE_LONG_MAX } from "@/lib/types";
import type { AppointmentStatus, Hours, TenantRow } from "@/lib/types";

type Ok = { ok: true };
type Fail = { ok: false; error: string };
type Result = Ok | Fail;

/**
 * Resolve the owner's tenant + an authenticated client. RLS scopes every
 * subsequent query to this tenant, but we still pass tenant_id on inserts.
 * Called at the top of each action (never inside try/catch) so the redirect
 * on the unauthenticated path propagates cleanly.
 */
async function requireTenant() {
  const tenant = await getMyTenant();
  if (!tenant) redirect("/login");
  const supabase = await createClient();
  return { tenant: tenant as TenantRow, supabase };
}

function revalidate(slug?: string) {
  revalidatePath("/panel");
  if (slug) revalidatePath(`/${slug}`);
}

// ── Turnos ────────────────────────────────────────────────────────────────────

export async function setAppointmentStatus(
  id: string,
  status: AppointmentStatus,
): Promise<Result> {
  const { supabase, tenant } = await requireTenant();
  const { error } = await supabase
    .from("appointments")
    .update({ status })
    .eq("id", id)
    .eq("tenant_id", tenant.id);
  if (error) return { ok: false, error: error.message };
  revalidate();
  return { ok: true };
}

// ── Bloqueos ────────────────────────────────────────────────────────────────

export async function blockSlot(dateISO: string, time: string): Promise<Result> {
  const { supabase, tenant } = await requireTenant();
  const { error } = await supabase.from("blocked_slots").insert({
    tenant_id: tenant.id,
    block_date: dateISO,
    block_time: time,
    reason: "manual",
  });
  if (error) return { ok: false, error: error.message };
  revalidate();
  return { ok: true };
}

export async function unblockSlot(dateISO: string, time: string): Promise<Result> {
  const { supabase, tenant } = await requireTenant();
  const { error } = await supabase
    .from("blocked_slots")
    .delete()
    .eq("tenant_id", tenant.id)
    .eq("block_date", dateISO)
    .eq("block_time", time);
  if (error) return { ok: false, error: error.message };
  revalidate();
  return { ok: true };
}

export async function setDayClosed(
  dateISO: string,
  closed: boolean,
): Promise<Result> {
  const { supabase, tenant } = await requireTenant();
  if (closed) {
    const { error } = await supabase.from("blocked_slots").insert({
      tenant_id: tenant.id,
      block_date: dateISO,
      block_time: null,
      reason: "cerrado",
    });
    if (error) return { ok: false, error: error.message };
  } else {
    const { error } = await supabase
      .from("blocked_slots")
      .delete()
      .eq("tenant_id", tenant.id)
      .eq("block_date", dateISO)
      .is("block_time", null);
    if (error) return { ok: false, error: error.message };
  }
  revalidate();
  return { ok: true };
}

// ── Servicios ─────────────────────────────────────────────────────────────────

export type NewService = {
  name: string;
  description?: string | null;
  description_long?: string | null;
  price_ars?: number | null;
  duration_min?: number;
};

/** Recorta al tope de la DB y devuelve null si queda vacío. */
function cleanLong(v: string | null | undefined): string | null {
  const t = v?.trim();
  return t ? t.slice(0, SERVICE_LONG_MAX) : null;
}

export async function createService(
  input: NewService,
): Promise<{ ok: true; id: string } | Fail> {
  const { supabase, tenant } = await requireTenant();
  const name = input.name.trim();
  if (!name) return { ok: false, error: "Poné un nombre para el servicio." };

  const { data: last } = await supabase
    .from("services")
    .select("sort_order")
    .eq("tenant_id", tenant.id)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  const sort_order = (last?.sort_order ?? -1) + 1;

  const { data, error } = await supabase
    .from("services")
    .insert({
      tenant_id: tenant.id,
      name,
      description: input.description?.trim() || null,
      description_long: cleanLong(input.description_long),
      price_ars: input.price_ars ?? null,
      duration_min: input.duration_min ?? 30,
      sort_order,
      active: true,
    })
    .select("id")
    .single();
  if (error || !data) return { ok: false, error: error?.message ?? "No se pudo crear." };
  revalidate(tenant.slug);
  return { ok: true, id: data.id };
}

export type ServicePatch = {
  name?: string;
  description?: string | null;
  description_long?: string | null;
  price_ars?: number | null;
  duration_min?: number;
  active?: boolean;
};

export async function updateService(
  id: string,
  patch: ServicePatch,
): Promise<Result> {
  const { supabase, tenant } = await requireTenant();
  const clean: ServicePatch = {};
  if (patch.name !== undefined) clean.name = patch.name.trim();
  if (patch.description !== undefined)
    clean.description = patch.description?.trim() || null;
  if (patch.description_long !== undefined)
    clean.description_long = cleanLong(patch.description_long);
  if (patch.price_ars !== undefined) clean.price_ars = patch.price_ars;
  if (patch.duration_min !== undefined) clean.duration_min = patch.duration_min;
  if (patch.active !== undefined) clean.active = patch.active;

  const { error } = await supabase
    .from("services")
    .update(clean)
    .eq("id", id)
    .eq("tenant_id", tenant.id);
  if (error) return { ok: false, error: error.message };
  revalidate(tenant.slug);
  return { ok: true };
}

export async function deleteService(id: string): Promise<Result> {
  const { supabase, tenant } = await requireTenant();
  const { error } = await supabase
    .from("services")
    .delete()
    .eq("id", id)
    .eq("tenant_id", tenant.id);
  if (error) return { ok: false, error: error.message };
  revalidate(tenant.slug);
  return { ok: true };
}

export async function reorderServices(idsInOrder: string[]): Promise<Result> {
  const { supabase, tenant } = await requireTenant();
  await Promise.all(
    idsInOrder.map((id, i) =>
      supabase
        .from("services")
        .update({ sort_order: i })
        .eq("id", id)
        .eq("tenant_id", tenant.id),
    ),
  );
  revalidate(tenant.slug);
  return { ok: true };
}

// ── Marca / Perfil ────────────────────────────────────────────────────────────

export type TenantPatch = Partial<
  Pick<
    TenantRow,
    | "barber_name"
    | "studio_name"
    | "tagline"
    | "bio"
    | "accent_hex"
    | "whatsapp"
    | "instagram"
    | "address_line"
    | "city"
    | "maps_query"
    | "timezone"
    | "booking_window_days"
  >
>;

const TENANT_FIELDS: (keyof TenantPatch)[] = [
  "barber_name",
  "studio_name",
  "tagline",
  "bio",
  "accent_hex",
  "whatsapp",
  "instagram",
  "address_line",
  "city",
  "maps_query",
  "timezone",
  "booking_window_days",
];

export async function updateTenant(patch: TenantPatch): Promise<Result> {
  const { supabase, tenant } = await requireTenant();
  const clean: Record<string, unknown> = {};
  for (const key of TENANT_FIELDS) {
    if (patch[key] === undefined) continue;
    let value: unknown = patch[key];
    if (key === "whatsapp" && typeof value === "string") {
      value = value.replace(/\D/g, "");
    }
    if (key === "instagram" && typeof value === "string") {
      value = value.replace(/^@+/, "").trim();
    }
    if (key === "booking_window_days") {
      value = Math.min(Math.max(Number(value) || 1, 1), 90);
    }
    if (typeof value === "string") value = value.trim();
    clean[key] = value;
  }
  if (Object.keys(clean).length === 0) return { ok: true };

  const { error } = await supabase
    .from("tenants")
    .update(clean as TenantPatch)
    .eq("id", tenant.id);
  if (error) return { ok: false, error: error.message };
  revalidate(tenant.slug);
  return { ok: true };
}

// ── Horarios ──────────────────────────────────────────────────────────────────

export async function updateHours(hours: Hours): Promise<Result> {
  const { supabase, tenant } = await requireTenant();
  const { error } = await supabase
    .from("tenants")
    .update({ hours: hours as unknown as Json })
    .eq("id", tenant.id);
  if (error) return { ok: false, error: error.message };
  revalidate(tenant.slug);
  return { ok: true };
}

export async function updateBookingWindow(days: number): Promise<Result> {
  const { supabase, tenant } = await requireTenant();
  const clamped = Math.min(Math.max(Math.round(days) || 1, 1), 90);
  const { error } = await supabase
    .from("tenants")
    .update({ booking_window_days: clamped })
    .eq("id", tenant.id);
  if (error) return { ok: false, error: error.message };
  revalidate(tenant.slug);
  return { ok: true };
}

// ── Media ─────────────────────────────────────────────────────────────────────

export async function setLogoUrl(url: string | null): Promise<Result> {
  const { supabase, tenant } = await requireTenant();
  const { error } = await supabase
    .from("tenants")
    .update({ logo_url: url })
    .eq("id", tenant.id);
  if (error) return { ok: false, error: error.message };
  revalidate(tenant.slug);
  return { ok: true };
}

export async function setHeroMedia(input: {
  video_url: string | null;
  poster_url: string | null;
}): Promise<Result> {
  const { supabase, tenant } = await requireTenant();
  const { error } = await supabase
    .from("tenants")
    .update({
      hero_video_url: input.video_url,
      hero_poster_url: input.poster_url,
    })
    .eq("id", tenant.id);
  if (error) return { ok: false, error: error.message };
  revalidate(tenant.slug);
  return { ok: true };
}

/** CSS object-position for the hero, e.g. "50% 35%". Which part of the video shows. */
export async function setHeroPosition(position: string): Promise<Result> {
  const { supabase, tenant } = await requireTenant();
  const clean = /^\d{1,3}% \d{1,3}%$/.test(position) ? position : "50% 50%";
  const { error } = await supabase
    .from("tenants")
    .update({ hero_position: clean })
    .eq("id", tenant.id);
  if (error) return { ok: false, error: error.message };
  revalidate(tenant.slug);
  return { ok: true };
}

export type NewGalleryItem = {
  type: "image" | "video";
  url: string;
  poster_url?: string | null;
  portrait?: boolean;
};

export async function addGalleryItem(
  input: NewGalleryItem,
): Promise<{ ok: true; id: string } | Fail> {
  const { supabase, tenant } = await requireTenant();
  const { data: last } = await supabase
    .from("gallery")
    .select("sort_order")
    .eq("tenant_id", tenant.id)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  const sort_order = (last?.sort_order ?? -1) + 1;

  const { data, error } = await supabase
    .from("gallery")
    .insert({
      tenant_id: tenant.id,
      type: input.type,
      url: input.url,
      poster_url: input.poster_url ?? null,
      portrait: input.portrait ?? false,
      sort_order,
    })
    .select("id")
    .single();
  if (error || !data)
    return { ok: false, error: error?.message ?? "No se pudo agregar." };
  revalidate(tenant.slug);
  return { ok: true, id: data.id };
}

export async function deleteGalleryItem(id: string): Promise<Result> {
  const { supabase, tenant } = await requireTenant();
  const { error } = await supabase
    .from("gallery")
    .delete()
    .eq("id", id)
    .eq("tenant_id", tenant.id);
  if (error) return { ok: false, error: error.message };
  revalidate(tenant.slug);
  return { ok: true };
}

export async function reorderGallery(idsInOrder: string[]): Promise<Result> {
  const { supabase, tenant } = await requireTenant();
  await Promise.all(
    idsInOrder.map((id, i) =>
      supabase
        .from("gallery")
        .update({ sort_order: i })
        .eq("id", id)
        .eq("tenant_id", tenant.id),
    ),
  );
  revalidate(tenant.slug);
  return { ok: true };
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

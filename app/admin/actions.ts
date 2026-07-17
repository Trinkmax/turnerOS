"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isPlatformAdmin } from "@/lib/data";
import { addDaysISO, todayISO } from "@/lib/format";

export type AdminActionResult = { ok: true } | { ok: false; error: string };

/** Every mutation re-verifies the operator server-side. */
async function assertAdmin() {
  if (!(await isPlatformAdmin())) throw new Error("No autorizado");
}

/**
 * Activate a tenant after confirming their payment.
 * paid_until defaults to hoy + 30 días when no date is given.
 */
export async function activateTenant(
  id: string,
  paidUntilISO?: string,
): Promise<AdminActionResult> {
  await assertAdmin();
  const supabase = await createClient();
  const paid_until = paidUntilISO ?? addDaysISO(todayISO(), 30);
  const { error } = await supabase
    .from("tenants")
    .update({ status: "active", paid_until })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin");
  return { ok: true };
}

export async function suspendTenant(id: string): Promise<AdminActionResult> {
  await assertAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("tenants")
    .update({ status: "suspended" })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin");
  return { ok: true };
}

export async function reactivateTenant(id: string): Promise<AdminActionResult> {
  await assertAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("tenants")
    .update({ status: "active" })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin");
  return { ok: true };
}

export async function setPaidUntil(
  id: string,
  dateISO: string,
): Promise<AdminActionResult> {
  await assertAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("tenants")
    .update({ paid_until: dateISO })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin");
  return { ok: true };
}

/**
 * Elimina una barbería por completo: borra el tenant (cascade a servicios,
 * turnos, galería y bloqueos) y, best-effort, el usuario de auth para liberar
 * el email. Irreversible. Solo admin (se re-verifica en el server y en la RPC).
 */
export async function deleteTenant(id: string): Promise<AdminActionResult> {
  await assertAdmin();
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_delete_tenant", {
    p_tenant_id: id,
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin");
  return { ok: true };
}

/** Sign the operator out of the console. */
export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

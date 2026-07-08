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

/** Sign the operator out of the console. */
export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

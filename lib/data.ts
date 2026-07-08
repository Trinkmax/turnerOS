import "server-only";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { PLATFORM } from "@/lib/platform";
import type { PublicTenantResult, TenantRow } from "@/lib/types";

/** Public payload for a barber page (SECURITY DEFINER RPC — safe for anon). */
export async function getPublicTenant(slug: string): Promise<PublicTenantResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_public_tenant", { p_slug: slug });
  if (error || data == null) return null;
  return data as unknown as PublicTenantResult;
}

/** The signed-in user (or null). */
export async function getSessionUser(): Promise<User | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

/** The tenant owned by the current session (any status), or null. */
export async function getMyTenant(): Promise<TenantRow | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase
    .from("tenants")
    .select("*")
    .eq("owner_id", user.id)
    .maybeSingle();
  return (data as TenantRow | null) ?? null;
}

/** Is the current session the platform operator (studios.system)? */
export async function isPlatformAdmin(): Promise<boolean> {
  const user = await getSessionUser();
  return !!user && user.email === PLATFORM.adminEmail;
}

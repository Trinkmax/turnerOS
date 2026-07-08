import { redirect } from "next/navigation";
import { isPlatformAdmin } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { TenantRow } from "@/lib/types";
import { AdminClient } from "@/components/admin/AdminClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  // Server-side guard (middleware also enforces this).
  if (!(await isPlatformAdmin())) redirect("/panel");

  const supabase = await createClient();
  const { data } = await supabase
    .from("tenants")
    .select("*")
    .order("created_at", { ascending: false });

  const tenants = (data as TenantRow[] | null) ?? [];

  return <AdminClient tenants={tenants} />;
}

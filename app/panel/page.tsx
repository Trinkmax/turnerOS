import { redirect } from "next/navigation";
import { getMyTenant } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { GalleryRow, ServiceRow } from "@/lib/types";
import { PanelShell } from "@/components/panel/PanelShell";

export const dynamic = "force-dynamic";

export default async function PanelPage() {
  const tenant = await getMyTenant();
  if (!tenant) redirect("/login");

  const supabase = await createClient();
  const [servicesRes, galleryRes] = await Promise.all([
    supabase
      .from("services")
      .select("*")
      .eq("tenant_id", tenant.id)
      .order("sort_order"),
    supabase
      .from("gallery")
      .select("*")
      .eq("tenant_id", tenant.id)
      .order("sort_order"),
  ]);

  const services = (servicesRes.data as ServiceRow[] | null) ?? [];
  const gallery = (galleryRes.data as GalleryRow[] | null) ?? [];

  return <PanelShell tenant={tenant} services={services} gallery={gallery} />;
}

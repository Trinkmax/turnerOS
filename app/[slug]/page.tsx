import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getMyTenant, getPublicTenant, getSessionUser } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_HOURS } from "@/lib/slots";
import type {
  GalleryItem,
  Hours,
  PublicTenant,
  Service,
  TenantRow,
} from "@/lib/types";
import { Reveal } from "@/components/Reveal";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicHero } from "@/components/public/PublicHero";
import { BookingFlow } from "@/components/public/BookingFlow";
import { Gallery } from "@/components/public/Gallery";
import { InfoSection } from "@/components/public/InfoSection";
import { WhatsAppFab } from "@/components/public/WhatsAppFab";
import { PublicFooter } from "@/components/public/PublicFooter";
import { ComingSoon } from "@/components/public/ComingSoon";

type Params = { params: Promise<{ slug: string }> };

/** Dedupe the tenant RPC across generateMetadata + render within one request. */
const loadTenant = cache(getPublicTenant);

// ── Metadata ─────────────────────────────────────────────────────────────────
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const res = await loadTenant(slug);

  if (res && res.status === "active") {
    const t = res.tenant;
    const title = `${t.barber_name} · ${t.studio_name}`;
    const description =
      t.tagline ||
      t.bio ||
      `Reservá tu turno con ${t.barber_name} en ${t.studio_name}. Online, las 24 horas.`;
    return {
      title: { absolute: title },
      description,
      alternates: { canonical: `/${slug}` },
      openGraph: {
        title,
        description,
        type: "website",
        locale: "es_AR",
        images: t.hero_poster_url ? [{ url: t.hero_poster_url }] : undefined,
      },
    };
  }

  return {
    title: { absolute: "Próximamente" },
    description: "Estamos preparando este turnero.",
    robots: { index: false },
  };
}

// ── Row → PublicTenant (owner preview) ────────────────────────────────────────
function rowToPublicTenant(row: TenantRow): PublicTenant {
  const hours = (row.hours as unknown as Hours) ?? DEFAULT_HOURS;
  return {
    id: row.id,
    slug: row.slug,
    barber_name: row.barber_name,
    studio_name: row.studio_name,
    tagline: row.tagline,
    bio: row.bio,
    accent_hex: row.accent_hex,
    whatsapp: row.whatsapp,
    instagram: row.instagram,
    address_line: row.address_line,
    city: row.city,
    maps_query: row.maps_query,
    timezone: row.timezone,
    logo_url: row.logo_url,
    hero_video_url: row.hero_video_url,
    hero_poster_url: row.hero_poster_url,
    hero_position: row.hero_position,
    booking_window_days: row.booking_window_days,
    hours,
  };
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default async function BarberPage({ params }: Params) {
  const { slug } = await params;
  const res = await loadTenant(slug);

  if (res === null) notFound();

  if (res.status === "active") {
    return (
      <FullPage
        tenant={res.tenant}
        services={res.services}
        gallery={res.gallery}
      />
    );
  }

  // pending / suspended — owner preview if the signed-in barber owns this slug.
  const user = await getSessionUser();
  if (user) {
    const my = await getMyTenant();
    if (my && my.slug === slug) {
      const supabase = await createClient();
      const [servicesRes, galleryRes] = await Promise.all([
        supabase
          .from("services")
          .select("*")
          .eq("tenant_id", my.id)
          .eq("active", true)
          .order("sort_order", { ascending: true }),
        supabase
          .from("gallery")
          .select("*")
          .eq("tenant_id", my.id)
          .order("sort_order", { ascending: true }),
      ]);

      const services: Service[] = (servicesRes.data ?? []).map((s) => ({
        id: s.id,
        name: s.name,
        description: s.description,
        description_long: s.description_long,
        price_ars: s.price_ars,
        duration_min: s.duration_min,
        sort_order: s.sort_order,
        active: s.active,
      }));
      const gallery: GalleryItem[] = (galleryRes.data ?? []).map((g) => ({
        id: g.id,
        type: g.type === "video" ? "video" : "image",
        url: g.url,
        poster_url: g.poster_url,
        portrait: g.portrait,
        sort_order: g.sort_order,
      }));

      return (
        <FullPage
          tenant={rowToPublicTenant(my)}
          services={services}
          gallery={gallery}
          preview
        />
      );
    }
  }

  return <ComingSoon slug={res.slug} />;
}

// ── Full page ─────────────────────────────────────────────────────────────────
function FullPage({
  tenant,
  services,
  gallery,
  preview = false,
}: {
  tenant: PublicTenant;
  services: Service[];
  gallery: GalleryItem[];
  preview?: boolean;
}) {
  const bookingTenant = {
    timezone: tenant.timezone,
    whatsapp: tenant.whatsapp,
    studio_name: tenant.studio_name,
    barber_name: tenant.barber_name,
    address_line: tenant.address_line,
    city: tenant.city,
    maps_query: tenant.maps_query,
    hours: tenant.hours,
    booking_window_days: tenant.booking_window_days,
  };

  return (
    <div
      className="relative"
      style={{ ["--color-accent" as string]: tenant.accent_hex }}
    >
      {preview && (
        <div className="sticky top-0 z-50 flex items-center justify-center gap-2 border-b border-white/10 bg-accent px-4 py-2 text-center text-xs font-semibold text-bg">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-bg/60" />
          Vista previa — tu turnero no está publicado todavía
        </div>
      )}

      <PublicHeader
        logoUrl={tenant.logo_url}
        studioName={tenant.studio_name || tenant.barber_name}
        topOffset={preview ? 40 : 0}
      />

      <PublicHero tenant={tenant} />

      {/* Booking */}
      <section id="reservar" className="relative py-20 sm:py-28">
        <div className="mx-auto max-w-lg px-6">
          <Reveal className="mb-8 text-center">
            <span className="eyebrow text-accent">Reservá</span>
            <h2 className="display mt-3 text-4xl text-ink sm:text-5xl">
              Tu turno, en segundos
            </h2>
            <p className="mt-4 text-sm text-muted">
              Elegí servicio, día y horario. Sin llamados, sin esperas.
            </p>
          </Reveal>
          <BookingFlow
            slug={tenant.slug}
            services={services}
            tenant={bookingTenant}
          />
        </div>
      </section>

      <Gallery items={gallery} barberName={tenant.barber_name} />

      <InfoSection tenant={tenant} />

      <PublicFooter tenant={tenant} />

      <WhatsAppFab whatsapp={tenant.whatsapp} barberName={tenant.barber_name} />
    </div>
  );
}

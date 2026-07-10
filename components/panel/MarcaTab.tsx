"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cn } from "@/lib/cn";
import type { Database } from "@/lib/database.types";
import type { GalleryRow, TenantRow } from "@/lib/types";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Instagram,
  MapPin,
  Spinner,
  Store,
  Trash,
  User,
  WhatsApp,
} from "@/components/icons";
import {
  addGalleryItem,
  deleteGalleryItem,
  reorderGallery,
  setHeroMedia,
  setHeroPosition,
  setLogoUrl,
  updateTenant,
  type TenantPatch,
} from "@/app/panel/actions";
import { MediaUploader } from "./MediaUploader";

type SB = SupabaseClient<Database>;

const ACCENTS = [
  { hex: "#c9c8cf", name: "Humo" },
  { hex: "#d8c9a3", name: "Arena" },
  { hex: "#c8a86a", name: "Oro" },
  { hex: "#c67b52", name: "Cobre" },
  { hex: "#b45c5c", name: "Ladrillo" },
  { hex: "#7f95b3", name: "Acero" },
  { hex: "#6fa08a", name: "Jade" },
  { hex: "#a89bc4", name: "Lavanda" },
];

const TIMEZONES = [
  { v: "America/Argentina/Buenos_Aires", l: "Buenos Aires" },
  { v: "America/Argentina/Cordoba", l: "Córdoba" },
  { v: "America/Argentina/Mendoza", l: "Mendoza" },
  { v: "America/Argentina/Salta", l: "Salta / NOA" },
  { v: "America/Argentina/Tucuman", l: "Tucumán" },
  { v: "America/Argentina/Jujuy", l: "Jujuy" },
  { v: "America/Argentina/Ushuaia", l: "Ushuaia / Sur" },
  { v: "America/Montevideo", l: "Montevideo (UY)" },
  { v: "America/Santiago", l: "Santiago (CL)" },
];

const HEX_RE = /^#([0-9a-fA-F]{6})$/;

type FormState = Pick<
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
>;

async function detectPortrait(file: File): Promise<boolean> {
  if (!file.type.startsWith("image/")) return false;
  try {
    const bmp = await createImageBitmap(file);
    const portrait = bmp.height > bmp.width;
    bmp.close();
    return portrait;
  } catch {
    return false;
  }
}

/** Grab a still frame from a video file (so its gallery card is never black). */
function captureVideoPoster(
  file: File,
): Promise<{ blob: Blob; portrait: boolean } | null> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;
    const url = URL.createObjectURL(file);
    video.src = url;

    let settled = false;
    const finish = (v: { blob: Blob; portrait: boolean } | null) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(url);
      resolve(v);
    };

    video.onloadeddata = () => {
      try {
        video.currentTime = Math.min(0.1, (video.duration || 1) / 2);
      } catch {
        finish(null);
      }
    };
    video.onseeked = () => {
      try {
        const w = video.videoWidth;
        const h = video.videoHeight;
        if (!w || !h) return finish(null);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return finish(null);
        ctx.drawImage(video, 0, 0, w, h);
        canvas.toBlob(
          (blob) => finish(blob ? { blob, portrait: h > w } : null),
          "image/jpeg",
          0.82,
        );
      } catch {
        finish(null);
      }
    };
    video.onerror = () => finish(null);
    setTimeout(() => finish(null), 8000);
  });
}

async function uploadVideoPoster(
  supabase: SB,
  tenantId: string,
  file: File,
): Promise<{ posterUrl: string | null; portrait: boolean }> {
  const cap = await captureVideoPoster(file);
  if (!cap) return { posterUrl: null, portrait: false };
  const path = `${tenantId}/gallery/${crypto.randomUUID()}-poster.jpg`;
  const { error } = await supabase.storage
    .from("tenant-media")
    .upload(path, cap.blob, { upsert: true, contentType: "image/jpeg" });
  if (error) return { posterUrl: null, portrait: cap.portrait };
  const posterUrl = supabase.storage.from("tenant-media").getPublicUrl(path).data
    .publicUrl;
  return { posterUrl, portrait: cap.portrait };
}

export function MarcaTab({
  tenant,
  initialGallery,
  supabase,
}: {
  tenant: TenantRow;
  initialGallery: GalleryRow[];
  supabase: SB;
}) {
  const initial: FormState = useMemo(
    () => ({
      barber_name: tenant.barber_name ?? "",
      studio_name: tenant.studio_name ?? "",
      tagline: tenant.tagline ?? "",
      bio: tenant.bio ?? "",
      accent_hex: tenant.accent_hex ?? "#c9c8cf",
      whatsapp: tenant.whatsapp ?? "",
      instagram: tenant.instagram ?? "",
      address_line: tenant.address_line ?? "",
      city: tenant.city ?? "",
      maps_query: tenant.maps_query ?? "",
      timezone: tenant.timezone ?? "America/Argentina/Cordoba",
    }),
    [tenant],
  );

  const [form, setForm] = useState<FormState>(initial);
  // Baseline updated on successful save so the "guardado" state can show.
  const [baseline, setBaseline] = useState<FormState>(initial);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [logoUrl, setLogo] = useState<string | null>(tenant.logo_url);
  const [heroVideo, setHeroVideo] = useState<string | null>(
    tenant.hero_video_url,
  );
  const [heroPoster, setHeroPoster] = useState<string | null>(
    tenant.hero_poster_url,
  );
  const [heroPosition, setHeroPos] = useState<string>(
    tenant.hero_position || "50% 50%",
  );
  const [gallery, setGallery] = useState<GalleryRow[]>(initialGallery);
  const [addKey, setAddKey] = useState(0);

  const dirty = (Object.keys(baseline) as (keyof FormState)[]).some(
    (k) => form[k] !== baseline[k],
  );

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  }

  async function saveFields() {
    setSaving(true);
    await updateTenant(form as TenantPatch);
    setBaseline(form);
    setSaving(false);
    setSaved(true);
  }

  const timezones = TIMEZONES.some((t) => t.v === form.timezone)
    ? TIMEZONES
    : [{ v: form.timezone, l: form.timezone }, ...TIMEZONES];

  const accentValid = HEX_RE.test(form.accent_hex);

  return (
    <div className="flex flex-col gap-4">
      {/* ── Identidad ─────────────────────────────────────────────── */}
      <Section
        icon={<User className="h-4 w-4" />}
        title="Identidad"
        subtitle="Tu nombre y el de tu estudio, como aparecen en tu página."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            label="Tu nombre"
            value={form.barber_name}
            onChange={(v) => set("barber_name", v)}
            placeholder="Ej. Simón"
          />
          <TextField
            label="Nombre del estudio"
            value={form.studio_name}
            onChange={(v) => set("studio_name", v)}
            placeholder="Ej. Mónaco Barber Studio"
          />
        </div>
        <TextField
          label="Frase / tagline"
          value={form.tagline}
          onChange={(v) => set("tagline", v)}
          placeholder="Cortes con actitud, sin apuros."
        />
        <TextArea
          label="Bio"
          value={form.bio}
          onChange={(v) => set("bio", v)}
          placeholder="Contá en pocas líneas quién sos y qué ofrecés."
        />
      </Section>

      {/* ── Color de acento ───────────────────────────────────────── */}
      <Section
        title="Color de acento"
        subtitle="El color que resalta botones y detalles en tu página."
      >
        <div className="flex flex-wrap gap-2.5">
          {ACCENTS.map((a) => {
            const active =
              form.accent_hex.toLowerCase() === a.hex.toLowerCase();
            return (
              <button
                key={a.hex}
                type="button"
                onClick={() => set("accent_hex", a.hex)}
                title={a.name}
                aria-label={a.name}
                className={cn(
                  "pressable h-10 w-10 rounded-full border-2 transition-transform",
                  active
                    ? "scale-110 border-ink"
                    : "border-white/15 hover:border-white/40",
                )}
                style={{ backgroundColor: a.hex }}
              >
                {active && (
                  <Check
                    className="mx-auto h-4 w-4"
                    style={{ color: "#0a0a0a" }}
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex items-center gap-3">
          <span
            className="h-10 w-10 shrink-0 rounded-xl border border-white/15"
            style={{
              backgroundColor: accentValid ? form.accent_hex : "transparent",
            }}
          />
          <div className="flex flex-1 items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.02] px-3 py-2.5">
            <span className="text-sm text-faint">#</span>
            <input
              value={form.accent_hex.replace(/^#/, "")}
              onChange={(e) =>
                set("accent_hex", "#" + e.target.value.replace(/[^0-9a-fA-F]/g, "").slice(0, 6))
              }
              placeholder="c9c8cf"
              className="w-full bg-transparent text-sm uppercase tracking-wide text-ink outline-none placeholder:text-faint"
            />
          </div>
        </div>
        {!accentValid && (
          <p className="mt-2 text-xs text-accent">
            Usá un código hexadecimal de 6 dígitos (ej. c9c8cf).
          </p>
        )}
      </Section>

      {/* ── Contacto y ubicación ──────────────────────────────────── */}
      <Section
        icon={<MapPin className="h-4 w-4" />}
        title="Contacto y ubicación"
        subtitle="Cómo te contactan y dónde te encontran."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            label="WhatsApp"
            icon={<WhatsApp className="h-3.5 w-3.5" />}
            value={form.whatsapp}
            onChange={(v) => set("whatsapp", v)}
            placeholder="+54 9 351 123 4567"
            inputMode="tel"
          />
          <TextField
            label="Instagram"
            icon={<Instagram className="h-3.5 w-3.5" />}
            value={form.instagram}
            onChange={(v) => set("instagram", v.replace(/^@+/, ""))}
            placeholder="tu.usuario"
            prefix="@"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            label="Dirección"
            value={form.address_line}
            onChange={(v) => set("address_line", v)}
            placeholder="Av. Colón 1234"
          />
          <TextField
            label="Ciudad"
            value={form.city}
            onChange={(v) => set("city", v)}
            placeholder="Córdoba"
          />
        </div>
        <TextField
          label="Búsqueda en Google Maps"
          value={form.maps_query}
          onChange={(v) => set("maps_query", v)}
          placeholder="Mónaco Barber Studio, Córdoba"
          hint="Lo que escribirías en Maps para encontrar tu local."
        />
        <div>
          <label className="mb-1.5 block text-[0.7rem] font-medium uppercase tracking-[0.12em] text-faint">
            Zona horaria
          </label>
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] px-3 py-2.5">
            <select
              value={form.timezone}
              onChange={(e) => set("timezone", e.target.value)}
              className="w-full bg-transparent text-sm text-ink outline-none [&>option]:bg-surface"
            >
              {timezones.map((t) => (
                <option key={t.v} value={t.v}>
                  {t.l}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Section>

      {/* Save bar for text fields */}
      <div className="sticky bottom-4 z-20">
        <button
          onClick={saveFields}
          disabled={!dirty || saving}
          className={cn(
            "pressable flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-semibold shadow-[0_20px_60px_-20px_rgba(0,0,0,0.9)] transition-opacity",
            saved && !dirty
              ? "border border-white/20 bg-white/[0.06] text-accent"
              : "bg-ink text-bg",
            !dirty && !saved && "opacity-40",
          )}
        >
          {saving ? (
            <>
              <Spinner className="h-4 w-4 animate-spin" />
              Guardando…
            </>
          ) : saved && !dirty ? (
            <>
              <Check className="h-4 w-4" />
              Datos guardados
            </>
          ) : (
            "Guardar cambios"
          )}
        </button>
      </div>

      {/* ── Media ─────────────────────────────────────────────────── */}
      <Section
        icon={<Store className="h-4 w-4" />}
        title="Logo"
        subtitle="Tu marca en PNG con fondo transparente. Se muestra en tu página y en el panel."
      >
        <MediaUploader
          tenantId={tenant.id}
          supabase={supabase}
          folder="logo"
          stableName="logo"
          accept="image/png"
          kind="image"
          maxMB={5}
          aspect="video"
          currentUrl={logoUrl}
          onUploaded={async (url) => {
            setLogo(url);
            await setLogoUrl(url);
          }}
          onClear={async () => {
            setLogo(null);
            await setLogoUrl(null);
          }}
        />
      </Section>

      <Section
        title="Video de portada"
        subtitle="El video que se reproduce de fondo en tu portada. Opcionalmente una imagen de respaldo (póster)."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <MediaUploader
            tenantId={tenant.id}
            supabase={supabase}
            folder="hero"
            stableName="hero"
            accept="video/*"
            kind="video"
            maxMB={50}
            aspect="video"
            label="Video"
            currentUrl={heroVideo}
            onUploaded={async (url) => {
              setHeroVideo(url);
              await setHeroMedia({ video_url: url, poster_url: heroPoster });
            }}
            onClear={async () => {
              setHeroVideo(null);
              await setHeroMedia({ video_url: null, poster_url: heroPoster });
            }}
          />
          <MediaUploader
            tenantId={tenant.id}
            supabase={supabase}
            folder="hero"
            stableName="hero-poster"
            accept="image/*"
            kind="image"
            maxMB={10}
            aspect="video"
            label="Póster (opcional)"
            currentUrl={heroPoster}
            onUploaded={async (url) => {
              setHeroPoster(url);
              await setHeroMedia({ video_url: heroVideo, poster_url: url });
            }}
            onClear={async () => {
              setHeroPoster(null);
              await setHeroMedia({ video_url: heroVideo, poster_url: null });
            }}
          />
        </div>

        {(heroVideo || heroPoster) && (
          <HeroFocusPicker
            videoUrl={heroVideo}
            posterUrl={heroPoster}
            value={heroPosition}
            onChange={setHeroPos}
            onCommit={(pos) => void setHeroPosition(pos)}
          />
        )}
      </Section>

      <Section
        title="Galería"
        subtitle="Fotos y videos de tus cortes y del estudio. Arrastrá para agregar."
      >
        {gallery.length > 0 && (
          <div className="mb-3 grid grid-cols-3 gap-2">
            {gallery.map((g, i) => (
              <GalleryTile
                key={g.id}
                item={g}
                first={i === 0}
                last={i === gallery.length - 1}
                onDelete={async () => {
                  setGallery((prev) => prev.filter((x) => x.id !== g.id));
                  await deleteGalleryItem(g.id);
                }}
                onMove={async (dir) => {
                  const idx = gallery.findIndex((x) => x.id === g.id);
                  const j = idx + dir;
                  if (j < 0 || j >= gallery.length) return;
                  const next = [...gallery];
                  [next[idx], next[j]] = [next[j], next[idx]];
                  setGallery(next);
                  await reorderGallery(next.map((x) => x.id));
                }}
              />
            ))}
          </div>
        )}

        <MediaUploader
          key={`gallery-add-${addKey}`}
          tenantId={tenant.id}
          supabase={supabase}
          folder="gallery"
          accept="image/*,video/*"
          kind="image"
          maxMB={50}
          compact
          onUploaded={async (url, file) => {
            const type: "image" | "video" = file.type.startsWith("video")
              ? "video"
              : "image";
            let posterUrl: string | null = null;
            let portrait = await detectPortrait(file);
            if (type === "video") {
              // Capture a still so the card never renders as a black rectangle.
              const p = await uploadVideoPoster(supabase, tenant.id, file);
              posterUrl = p.posterUrl;
              portrait = p.portrait;
            }
            const res = await addGalleryItem({
              type,
              url,
              poster_url: posterUrl,
              portrait,
            });
            if (res.ok) {
              setGallery((prev) => [
                ...prev,
                {
                  id: res.id,
                  tenant_id: tenant.id,
                  type,
                  url,
                  poster_url: posterUrl,
                  portrait,
                  sort_order: prev.length,
                  created_at: new Date().toISOString(),
                },
              ]);
            }
            setAddKey((k) => k + 1);
          }}
        />
      </Section>
    </div>
  );
}

/* ── Building blocks ──────────────────────────────────────────────────────── */
function Section({
  icon,
  title,
  subtitle,
  children,
}: {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[1.5rem] border border-white/[0.08] bg-white/[0.02] p-5">
      <div className="mb-4 flex items-start gap-3">
        {icon && (
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/[0.05] text-accent">
            {icon}
          </span>
        )}
        <div>
          <h3 className="display text-xl text-ink">{title}</h3>
          {subtitle && (
            <p className="mt-1 text-xs leading-relaxed text-muted">{subtitle}</p>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  );
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
  hint,
  icon,
  prefix,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: string;
  icon?: React.ReactNode;
  prefix?: string;
  inputMode?: "text" | "tel" | "url";
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center gap-1.5 text-[0.7rem] font-medium uppercase tracking-[0.12em] text-faint">
        {icon && <span className="text-accent">{icon}</span>}
        {label}
      </span>
      <div className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.02] px-3 py-2.5 transition-colors focus-within:border-white/30">
        {prefix && <span className="text-sm text-faint">{prefix}</span>}
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          inputMode={inputMode}
          className="w-full min-w-0 bg-transparent text-sm text-ink outline-none placeholder:text-faint"
        />
      </div>
      {hint && <span className="mt-1 block text-[0.7rem] text-faint">{hint}</span>}
    </label>
  );
}

function TextArea({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[0.7rem] font-medium uppercase tracking-[0.12em] text-faint">
        {label}
      </span>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={3}
        className="w-full resize-none rounded-xl border border-white/[0.08] bg-white/[0.02] px-3 py-2.5 text-sm leading-relaxed text-ink outline-none transition-colors placeholder:text-faint focus:border-white/30"
      />
    </label>
  );
}

function GalleryTile({
  item,
  first,
  last,
  onDelete,
  onMove,
}: {
  item: GalleryRow;
  first: boolean;
  last: boolean;
  onDelete: () => void;
  onMove: (dir: -1 | 1) => void;
}) {
  const [confirm, setConfirm] = useState(false);
  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-xl border border-white/[0.08] bg-white/[0.02]",
        item.portrait ? "aspect-[3/4]" : "aspect-square",
      )}
    >
      {item.type === "video" ? (
        <video
          src={item.url}
          poster={item.poster_url ?? undefined}
          className="h-full w-full object-cover"
          muted
          playsInline
          preload="metadata"
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.url}
          alt="Foto de la galería"
          className="h-full w-full object-cover"
        />
      )}

      <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-black/70 via-transparent to-black/40 p-1.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
        <div className="flex justify-end">
          {confirm ? (
            <div className="flex gap-1">
              <button
                onClick={() => setConfirm(false)}
                className="pressable rounded-full bg-black/60 px-2 py-1 text-[0.6rem] font-medium text-ink backdrop-blur-sm"
              >
                No
              </button>
              <button
                onClick={onDelete}
                className="pressable rounded-full bg-accent px-2 py-1 text-[0.6rem] font-semibold text-bg"
              >
                Borrar
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirm(true)}
              className="pressable flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-ink backdrop-blur-sm"
              aria-label="Borrar"
            >
              <Trash className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <div className="flex justify-between">
          <button
            onClick={() => onMove(-1)}
            disabled={first}
            className="pressable flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-ink backdrop-blur-sm disabled:opacity-30"
            aria-label="Mover antes"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onMove(1)}
            disabled={last}
            className="pressable flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-ink backdrop-blur-sm disabled:opacity-30"
            aria-label="Mover después"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Hero focus picker — elegí qué parte del video se ve en la portada ─────── */
function parsePos(v: string): [number, number] {
  const m = v.match(/(\d{1,3})%\s+(\d{1,3})%/);
  if (!m) return [50, 50];
  const clamp = (n: number) => Math.min(100, Math.max(0, n));
  return [clamp(Number(m[1])), clamp(Number(m[2]))];
}

function HeroFocusPicker({
  videoUrl,
  posterUrl,
  value,
  onChange,
  onCommit,
}: {
  videoUrl: string | null;
  posterUrl: string | null;
  value: string;
  onChange: (pos: string) => void;
  onCommit: (pos: string) => void;
}) {
  const [x, y] = parsePos(value);
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-ink">Encuadre de la portada</p>
      <p className="mb-3 text-xs leading-relaxed text-muted">
        Arrastrá el punto para elegir qué parte del video se ve. La mayoría de tus
        clientes entran desde el <span className="text-ink">celular</span> — dejalo
        lindo ahí. Podés arrastrar sobre cualquiera de las dos vistas.
      </p>
      <div className="flex items-start gap-3">
        <FocusPreview
          label="Celular"
          shape="portrait"
          className="w-28 shrink-0 sm:w-36"
          videoUrl={videoUrl}
          posterUrl={posterUrl}
          x={x}
          y={y}
          onChange={onChange}
          onCommit={onCommit}
        />
        <FocusPreview
          label="Escritorio"
          shape="landscape"
          className="min-w-0 flex-1"
          videoUrl={videoUrl}
          posterUrl={posterUrl}
          x={x}
          y={y}
          onChange={onChange}
          onCommit={onCommit}
        />
      </div>
    </div>
  );
}

function FocusPreview({
  label,
  shape,
  className,
  videoUrl,
  posterUrl,
  x,
  y,
  onChange,
  onCommit,
}: {
  label: string;
  shape: "portrait" | "landscape";
  className: string;
  videoUrl: string | null;
  posterUrl: string | null;
  x: number;
  y: number;
  onChange: (pos: string) => void;
  onCommit: (pos: string) => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const vidRef = useRef<HTMLVideoElement>(null);

  // Show a still frame (no looping playback) so it's light and easy to frame.
  useEffect(() => {
    const v = vidRef.current;
    if (!v) return;
    const showFrame = () => {
      try {
        if (v.currentTime === 0) v.currentTime = 0.1;
      } catch {
        /* ignore */
      }
    };
    v.addEventListener("loadeddata", showFrame);
    return () => v.removeEventListener("loadeddata", showFrame);
  }, []);

  function posFrom(clientX: number, clientY: number): string {
    const el = boxRef.current;
    if (!el) return `${x}% ${y}%`;
    const r = el.getBoundingClientRect();
    const px = Math.min(100, Math.max(0, Math.round(((clientX - r.left) / r.width) * 100)));
    const py = Math.min(100, Math.max(0, Math.round(((clientY - r.top) / r.height) * 100)));
    return `${px}% ${py}%`;
  }

  return (
    <div className={className}>
      <p className="mb-1.5 text-[0.7rem] font-medium uppercase tracking-[0.1em] text-faint">
        {label}
      </p>
      <div
        ref={boxRef}
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          onChange(posFrom(e.clientX, e.clientY));
        }}
        onPointerMove={(e) => {
          if (dragging.current) onChange(posFrom(e.clientX, e.clientY));
        }}
        onPointerUp={(e) => {
          if (!dragging.current) return;
          dragging.current = false;
          onCommit(posFrom(e.clientX, e.clientY));
        }}
        className={cn(
          "relative w-full cursor-crosshair touch-none select-none overflow-hidden rounded-2xl border border-white/[0.1] bg-black",
          shape === "portrait" ? "aspect-[9/16]" : "aspect-video",
        )}
      >
        {videoUrl ? (
          <video
            ref={vidRef}
            src={videoUrl}
            poster={posterUrl ?? undefined}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            style={{ objectPosition: `${x}% ${y}%` }}
            muted
            playsInline
            preload="metadata"
          />
        ) : posterUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={posterUrl}
            alt=""
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            style={{ objectPosition: `${x}% ${y}%` }}
          />
        ) : null}
        <div className="pointer-events-none absolute inset-0 bg-black/[0.06]" />
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${x}%`, top: `${y}%` }}
        >
          <span className="block h-7 w-7 rounded-full border-2 border-white bg-white/10 shadow-[0_0_0_2px_rgba(0,0,0,0.45)] backdrop-blur-[1px]" />
        </div>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cn } from "@/lib/cn";
import type { Database } from "@/lib/database.types";
import { ImageIcon, Spinner, Upload, VideoIcon, X } from "@/components/icons";

type SB = SupabaseClient<Database>;

export function MediaUploader({
  tenantId,
  folder,
  accept,
  onUploaded,
  onClear,
  supabase,
  stableName,
  kind = "image",
  maxMB = 50,
  currentUrl,
  label,
  hint,
  aspect = "video",
  compact = false,
}: {
  tenantId: string;
  folder: "logo" | "hero" | "gallery";
  accept: string;
  onUploaded: (publicUrl: string, file: File) => void | Promise<void>;
  onClear?: () => void | Promise<void>;
  supabase: SB;
  /** For single logo/hero: stable filename (no extension). Keeps ${tenantId}/ prefix. */
  stableName?: string;
  kind?: "image" | "video";
  maxMB?: number;
  currentUrl?: string | null;
  label?: string;
  hint?: string;
  aspect?: "square" | "video" | "portrait";
  compact?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(currentUrl ?? null);
  const [uploading, setUploading] = useState(false);
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPreview(currentUrl ?? null);
  }, [currentUrl]);

  function accepts(file: File): boolean {
    if (!accept || accept === "*") return true;
    return accept.split(",").some((a) => {
      const t = a.trim();
      if (t.endsWith("/*")) return file.type.startsWith(t.slice(0, -1));
      return file.type === t;
    });
  }

  async function handleFile(file: File) {
    setError(null);
    if (!accepts(file)) {
      setError(
        accept === "image/png"
          ? "El logo tiene que ser un PNG (idealmente con fondo transparente)."
          : "Ese tipo de archivo no está permitido.",
      );
      return;
    }
    if (file.size > maxMB * 1024 * 1024) {
      setError(`El archivo supera el máximo de ${maxMB}MB.`);
      return;
    }

    setUploading(true);
    const localPreview = URL.createObjectURL(file);
    setPreview(localPreview);

    const ext =
      file.name.split(".").pop()?.toLowerCase() ||
      (kind === "video" ? "mp4" : "jpg");
    const path = stableName
      ? `${tenantId}/${stableName}.${ext}`
      : `${tenantId}/${folder}/${crypto.randomUUID()}.${ext}`;

    const { error: upErr } = await supabase.storage
      .from("tenant-media")
      .upload(path, file, { upsert: true, contentType: file.type || undefined });

    if (upErr) {
      setError("No se pudo subir. Probá de nuevo.");
      setUploading(false);
      setPreview(currentUrl ?? null);
      URL.revokeObjectURL(localPreview);
      return;
    }

    let url = supabase.storage.from("tenant-media").getPublicUrl(path).data
      .publicUrl;
    // Cache-bust stable filenames so the new asset shows immediately.
    if (stableName) url += `?v=${Date.now()}`;

    await onUploaded(url, file);
    setUploading(false);
    URL.revokeObjectURL(localPreview);
    setPreview(url);
  }

  function onInput(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = "";
  }

  const aspectCls =
    aspect === "square"
      ? "aspect-square"
      : aspect === "portrait"
        ? "aspect-[3/4]"
        : "aspect-video";

  return (
    <div>
      {label && (
        <p className="mb-1.5 text-sm font-medium text-ink">{label}</p>
      )}
      {hint && <p className="mb-2 text-xs text-muted">{hint}</p>}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const file = e.dataTransfer.files?.[0];
          if (file) handleFile(file);
        }}
        className={cn(
          "relative overflow-hidden rounded-2xl border transition-colors",
          drag
            ? "border-accent bg-white/[0.05]"
            : "border-white/[0.1] bg-white/[0.02]",
          compact ? "" : aspectCls,
        )}
      >
        {preview ? (
          <>
            {kind === "video" ? (
              <video
                src={preview}
                className="h-full w-full object-cover"
                muted
                playsInline
                controls={false}
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={preview}
                alt={label ?? "Vista previa"}
                className={cn(
                  "h-full w-full",
                  folder === "logo" ? "object-contain p-4" : "object-cover",
                )}
              />
            )}

            {/* Overlay controls */}
            <div className="absolute inset-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/70 via-transparent to-transparent p-2.5">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="pressable inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/50 px-3 py-1.5 text-xs font-medium text-ink backdrop-blur-sm hover:bg-black/70"
              >
                <Upload className="h-3.5 w-3.5" />
                Cambiar
              </button>
              {onClear && (
                <button
                  type="button"
                  onClick={async () => {
                    setPreview(null);
                    await onClear();
                  }}
                  className="pressable inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/50 text-ink backdrop-blur-sm hover:bg-black/70"
                  aria-label="Quitar"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className={cn(
              "flex w-full flex-col items-center justify-center gap-2 text-center",
              compact ? "py-8" : "h-full",
            )}
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/[0.05] text-accent">
              {kind === "video" ? (
                <VideoIcon className="h-5 w-5" />
              ) : (
                <ImageIcon className="h-5 w-5" />
              )}
            </span>
            <span className="text-sm font-medium text-ink">
              Tocá o arrastrá un archivo
            </span>
            <span className="text-[0.7rem] text-faint">
              {kind === "video" ? "Video" : "Imagen"} · máx {maxMB}MB
            </span>
          </button>
        )}

        {uploading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-bg/70 backdrop-blur-sm">
            <Spinner className="h-6 w-6 animate-spin text-accent" />
            <span className="text-xs font-medium text-ink">Subiendo…</span>
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={onInput}
        className="hidden"
      />

      {error && <p className="mt-2 text-xs text-accent">{error}</p>}
    </div>
  );
}

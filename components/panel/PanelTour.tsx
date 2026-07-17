"use client";

import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";
import { ArrowLeft, ArrowRight, Check, Sparkle, X } from "@/components/icons";

export type Tab = "turnos" | "servicios" | "horarios" | "marca";

const SEEN_KEY = "turneros_tour_v1";

type Step = {
  /** Tab a la que llevar al barbero al entrar al paso (null = no cambia). */
  tab: Tab | null;
  /** data-tour del elemento a iluminar (null = tarjeta centrada). */
  target: string | null;
  title: string;
  body: string;
};

/**
 * Tour guiado del panel: ilumina cada sección, va cambiando de pestaña y
 * explica paso a paso cómo dejar el turnero listo. Se abre solo la primera vez
 * (localStorage) y queda un botón "Guía" para volver a verlo cuando quieras.
 */
export function PanelTour({
  setTab,
  isActive,
  firstName,
}: {
  setTab: (t: Tab) => void;
  isActive: boolean;
  firstName?: string;
}) {
  const steps: Step[] = [
    {
      tab: null,
      target: null,
      title: `¡Bienvenido${firstName ? `, ${firstName}` : ""}!`,
      body: "Te muestro en 30 segundos cómo dejar tu turnero listo para recibir clientes. Podés saltear cuando quieras.",
    },
    {
      tab: "servicios",
      target: "tab-servicios",
      title: "1 · Tus servicios",
      body: "Cargá tus cortes, color, barba… con su precio y duración. Es lo que tus clientes eligen al reservar.",
    },
    {
      tab: "horarios",
      target: "tab-horarios",
      title: "2 · Tus horarios",
      body: "Definí los días y las horas que atendés. El turnero solo ofrece turnos cuando estás disponible.",
    },
    {
      tab: "marca",
      target: "tab-marca",
      title: "3 · Tu marca",
      body: "Subí tu logo, fotos y videos de tus trabajos. Tu turnero, con tu identidad.",
    },
    {
      tab: "turnos",
      target: "tab-turnos",
      title: "4 · Tus turnos",
      body: "Acá caen las reservas en tiempo real: quién viene, a qué hora y con qué servicio.",
    },
    {
      tab: null,
      target: "ver-turnero",
      title: "Compartí tu turnero",
      body: "Este botón abre tu página pública. Copiá el link y compartilo en Instagram, WhatsApp y donde quieras.",
    },
    ...(isActive
      ? []
      : [
          {
            tab: null as Tab | null,
            target: "activar",
            title: "Activá tu cuenta",
            body: "Para empezar a recibir turnos, enviá el comprobante de pago. Te activamos al instante.",
          },
        ]),
    {
      tab: "servicios",
      target: null,
      title: "¡Todo listo!",
      body: "Eso es todo. Empezá por tus servicios y en minutos tenés tu barbería online. Cualquier duda, escribinos.",
    },
  ];
  const total = steps.length;

  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => setMounted(true), []);

  const markSeen = () => {
    try {
      localStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* localStorage no disponible */
    }
  };

  // Abrir solo la primera vez.
  useEffect(() => {
    if (!mounted) return;
    let seen = false;
    try {
      seen = localStorage.getItem(SEEN_KEY) === "1";
    } catch {
      seen = false;
    }
    if (!seen) {
      const t = window.setTimeout(() => {
        setI(0);
        setOpen(true);
      }, 650);
      return () => window.clearTimeout(t);
    }
  }, [mounted]);

  const close = useCallback(() => {
    setOpen(false);
    setRect(null);
    markSeen();
  }, []);
  const go = useCallback(
    (n: number) => setI(Math.max(0, Math.min(total - 1, n))),
    [total],
  );
  const start = () => {
    setI(0);
    setOpen(true);
  };

  // Al cambiar de paso: mover de pestaña y medir el objetivo a iluminar.
  useEffect(() => {
    if (!open) return;
    const s = steps[i];
    if (s.tab) setTab(s.tab);

    let r1 = 0;
    let r2 = 0;
    const measure = () => {
      if (!s.target) {
        setRect(null);
        return;
      }
      const el = document.querySelector<HTMLElement>(`[data-tour="${s.target}"]`);
      if (el) {
        el.scrollIntoView({ block: "nearest" });
        setRect(el.getBoundingClientRect());
      } else {
        setRect(null);
      }
    };
    // Dos rAF: esperamos a que el cambio de pestaña pinte antes de medir.
    r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(measure);
    });
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, open]);

  // Teclado: Esc cierra, flechas navegan.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight" && i < total - 1) go(i + 1);
      else if (e.key === "ArrowLeft" && i > 0) go(i - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, i, total, go, close]);

  if (!mounted) return null;

  const isLast = i === total - 1;
  const s = steps[i];

  return (
    <>
      {/* Launcher — vuelve a abrir la guía cuando quieras */}
      {!open && (
        <button
          type="button"
          onClick={start}
          className="pressable fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full border border-white/12 bg-surface/90 px-4 py-2.5 text-sm font-medium text-ink shadow-[0_12px_40px_-12px_rgba(0,0,0,0.9)] backdrop-blur hover:border-white/25"
        >
          <Sparkle className="h-4 w-4 text-accent" />
          Guía
        </button>
      )}

      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[100]"
            role="dialog"
            aria-modal="true"
            aria-label="Guía de configuración"
          >
            {/* Foco / oscurecido */}
            {rect ? (
              <div
                className="pointer-events-none absolute transition-all duration-300 ease-[var(--ease-out)]"
                style={{
                  top: rect.top - 6,
                  left: rect.left - 6,
                  width: rect.width + 12,
                  height: rect.height + 12,
                  borderRadius: 16,
                  boxShadow: "0 0 0 9999px rgba(4,4,4,0.82)",
                  outline: "2px solid rgba(201,200,207,0.75)",
                  outlineOffset: 3,
                }}
              />
            ) : (
              <div className="pointer-events-none absolute inset-0 bg-black/[0.82]" />
            )}

            {/* Tarjeta */}
            <div className="absolute inset-x-0 px-4" style={cardVertical(rect)}>
              <div className="pop-in mx-auto w-full max-w-sm rounded-2xl border border-white/12 bg-surface p-5 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]">
                <div className="flex items-center justify-between">
                  <span className="eyebrow text-faint">
                    Guía · {i + 1} de {total}
                  </span>
                  <button
                    type="button"
                    onClick={close}
                    aria-label="Cerrar guía"
                    className="pressable -mr-1 flex h-8 w-8 items-center justify-center rounded-full text-muted hover:text-ink"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <h3 className="display mt-2 text-2xl text-ink">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.body}</p>

                {/* Progreso */}
                <div className="mt-4 flex items-center gap-1.5">
                  {steps.map((_, k) => (
                    <span
                      key={k}
                      className={cn(
                        "h-1.5 rounded-full transition-all duration-300 ease-[var(--ease-out)]",
                        k === i
                          ? "w-5 bg-ink"
                          : k < i
                            ? "w-1.5 bg-white/40"
                            : "w-1.5 bg-white/12",
                      )}
                    />
                  ))}
                </div>

                <div className="mt-5 flex items-center justify-between gap-3">
                  {i > 0 ? (
                    <button
                      type="button"
                      onClick={() => go(i - 1)}
                      className="pressable inline-flex h-11 items-center gap-1.5 rounded-full border border-white/10 px-4 text-sm font-medium text-muted hover:text-ink"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Atrás
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={close}
                      className="pressable inline-flex h-11 items-center rounded-full px-4 text-sm font-medium text-muted hover:text-ink"
                    >
                      Saltar
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => (isLast ? close() : go(i + 1))}
                    className="pressable group inline-flex h-11 items-center gap-2 rounded-full bg-ink pl-5 pr-4 text-sm font-semibold text-bg"
                  >
                    {isLast ? "Terminar" : "Siguiente"}
                    {isLast ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-[var(--ease-out)] group-hover:translate-x-0.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

/** Ubica la tarjeta arriba o abajo del área iluminada (o centrada si no hay). */
function cardVertical(rect: DOMRect | null): CSSProperties {
  if (typeof window === "undefined" || !rect) {
    return { top: "50%", transform: "translateY(-50%)" };
  }
  const belowTop = rect.top < window.innerHeight * 0.45;
  if (belowTop) {
    return { top: Math.min(rect.bottom + 16, window.innerHeight - 24) };
  }
  return { bottom: window.innerHeight - rect.top + 16 };
}

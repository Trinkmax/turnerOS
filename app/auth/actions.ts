"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/** Slug rules (mirror the DB): 3–40 chars, a–z 0–9 y guiones, sin empezar/terminar en guion. */
const SLUG_RE = /^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$/;

export type SignupState = {
  error?: string | null;
  needsConfirm?: boolean;
  /** Cuenta creada con sesión activa → el cliente muestra el reveal de pago. */
  ok?: boolean;
  slug?: string;
  barberName?: string;
};

export type LoginState = {
  error?: string | null;
};

/** Solo permitimos redirecciones internas (evita open-redirect). */
function safeNext(next: unknown): string | null {
  if (typeof next !== "string") return null;
  if (!next.startsWith("/") || next.startsWith("//")) return null;
  return next;
}

// ── Alta de barbero ──────────────────────────────────────────────────────────
export async function signUpBarber(
  _prev: SignupState,
  formData: FormData,
): Promise<SignupState> {
  const studio_name = String(formData.get("studio_name") ?? "").trim();
  const barber_name = String(formData.get("barber_name") ?? "").trim();
  const slug = String(formData.get("slug") ?? "")
    .trim()
    .toLowerCase();
  const whatsapp = String(formData.get("whatsapp") ?? "").trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  // Validaciones
  if (!studio_name) return { error: "Poné el nombre de tu barbería." };
  if (!barber_name) return { error: "Poné tu nombre." };
  if (!SLUG_RE.test(slug))
    return {
      error:
        "El link tiene que tener entre 3 y 40 caracteres: letras, números y guiones.",
    };
  if (whatsapp.replace(/\D/g, "").length < 8)
    return { error: "Poné un WhatsApp válido (con característica)." };
  if (password.length < 6)
    return { error: "La contraseña tiene que tener al menos 6 caracteres." };

  const supabase = await createClient();

  // ¿El link está libre?
  const { data: available, error: slugErr } = await supabase.rpc(
    "slug_available",
    { p_slug: slug },
  );
  if (slugErr) return { error: "No pudimos verificar el link. Probá de nuevo." };
  if (available === false)
    return { error: "Ese link ya está tomado. Probá otro." };

  // Alta de cuenta (un trigger en la DB crea el tenant en estado 'pending')
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { slug, barber_name, studio_name, whatsapp },
      emailRedirectTo: `${siteUrl}/pago`,
    },
  });

  if (error) {
    const msg = (error.message || "").toLowerCase();
    if (
      error.code === "user_already_exists" ||
      msg.includes("already registered") ||
      msg.includes("already been registered")
    ) {
      return { error: "Ya existe una cuenta con ese email." };
    }
    return { error: "No pudimos crear la cuenta. Probá de nuevo." };
  }

  // Con confirmación de email desactivada llega una sesión → mostramos el reveal
  // de activación (alias + monto) en la misma pantalla, sin navegar. El barbero
  // puede ir a /pago o /panel desde ahí.
  if (data.session) return { ok: true, slug, barberName: barber_name };

  // Con confirmación activada, hay que verificar el email primero.
  return { needsConfirm: true };
}

// ── Inicio de sesión ──────────────────────────────────────────────────────────
export async function signInBarber(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));

  if (!email || !password)
    return { error: "Completá tu email y contraseña." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) return { error: "Email o contraseña incorrectos." };

  if (data.user?.app_metadata?.role === "admin") redirect("/admin");
  redirect(next ?? "/panel");
}

// ── Cerrar sesión ─────────────────────────────────────────────────────────────
export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

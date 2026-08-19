// ─────────────────────────────────────────────────────────────────────────────
// turnerOS — plataforma (studios.system). Constantes del producto, NO de un
// barbero. El branding de cada barbero vive en la DB (tabla `tenants`).
// ─────────────────────────────────────────────────────────────────────────────

import { waHref } from "./format";

export const PLATFORM = {
  /** Nombre del producto. */
  name: "turnerOS",
  /** Dominio público (turneros.net/<slug>). */
  domain: "turneros.net",
  /** Alias del operador que aparece en el alta de cuenta. */
  alias: "studios.system",
  /** WhatsApp de pago y soporte, en formato internacional (sin + ni espacios). */
  whatsapp: "5492494661329",
  /** Como se muestra al usuario. */
  whatsappPretty: "+54 9 2494 66-1329",
  /** Precio mensual en ARS. */
  priceARS: 15000,
  // El operador (admin) NO se define por email hardcodeado: se marca con
  // app_metadata.role = 'admin' en el usuario (ver is_platform_admin() en la DB).
  /** Logo del producto (fondo transparente). Solo en footers / marketing. */
  logo: "/turnerOS_logo.png",
  /** Web del estudio que hace turnerOS. */
  madeByUrl: "https://studiossystem.com/",
} as const;

/** Link a WhatsApp de studios.system con un mensaje prellenado.
 *  Pasa por `waHref` a propósito: ahí vive el fix de emojis (ver su comentario). */
export function platformWa(text: string): string {
  return waHref(PLATFORM.whatsapp, text);
}

/** Mensaje estándar para enviar el comprobante de pago. */
export function paymentWaText(slug?: string): string {
  return [
    `Hola ${PLATFORM.alias}! Te envío el comprobante de pago de turnerOS ($${PLATFORM.priceARS.toLocaleString("es-AR")}/mes).`,
    slug ? `Mi turnero: ${PLATFORM.domain}/${slug}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}

/** Mensaje estándar de soporte para barberos. */
export function supportWaText(slug?: string): string {
  return [
    `Hola ${PLATFORM.alias}! Necesito ayuda con mi turnero de turnerOS.`,
    slug ? `Mi cuenta: ${PLATFORM.domain}/${slug}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}

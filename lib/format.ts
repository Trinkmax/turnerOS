// ─────────────────────────────────────────────────────────────────────────────
// Formateo puro (fechas, precios, teléfonos, links). Sin estado de negocio: el
// timezone / query de mapa se pasan por parámetro (multitenant).
// ─────────────────────────────────────────────────────────────────────────────

const DEFAULT_TZ = "America/Argentina/Cordoba";
const CAP = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Today's date as YYYY-MM-DD in the given timezone. */
export function todayISO(tz: string = DEFAULT_TZ): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** Current HH:MM in the given timezone. */
export function nowHHMM(tz: string = DEFAULT_TZ): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date());
}

/** Add days to a YYYY-MM-DD string using UTC math (no DST drift). */
export function addDaysISO(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

/** Weekday of a YYYY-MM-DD (0=Sun … 6=Sat). */
export function weekdayOf(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function atNoonUTC(iso: string): Date {
  return new Date(iso + "T12:00:00Z");
}

/** "Vie" */
export function weekdayShort(iso: string): string {
  return CAP(
    new Intl.DateTimeFormat("es-AR", { weekday: "short", timeZone: "UTC" })
      .format(atNoonUTC(iso))
      .replace(".", ""),
  );
}

/** Day number, e.g. 12 */
export function dayNum(iso: string): number {
  return Number(iso.split("-")[2]);
}

/** "Hoy", "Mañana" or "Vie 12" */
export function relativeDayLabel(iso: string, tz: string = DEFAULT_TZ): string {
  const today = todayISO(tz);
  if (iso === today) return "Hoy";
  if (iso === addDaysISO(today, 1)) return "Mañana";
  return `${weekdayShort(iso)} ${dayNum(iso)}`;
}

/** "Viernes 12 de julio" (solo la primera letra en mayúscula) */
export function longDate(iso: string): string {
  return CAP(
    new Intl.DateTimeFormat("es-AR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    }).format(atNoonUTC(iso)),
  );
}

/** "Vie 12 jul" */
export function mediumDate(iso: string): string {
  return CAP(
    new Intl.DateTimeFormat("es-AR", {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    })
      .format(atNoonUTC(iso))
      .replace(/\./g, ""),
  );
}

/** "9:00" · acepta "09:00" o "09:00:00" */
export function prettyTime(t: string): string {
  const [h, m] = t.split(":");
  return `${Number(h)}:${m}`;
}

/** "HH:MM" desde "HH:MM:SS" */
export function hhmm(t: string): string {
  return t.slice(0, 5);
}

/** Slug prolijo desde texto libre: saca acentos, minúsculas, lo no-alfanumérico
 *  pasa a guion y recorta los extremos. "Barbería Central" → "barberia-central".
 *  Espeja las reglas del slug en la DB (3–40, sin empezar/terminar en guion). */
export function slugify(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // saca diacríticos (í→i, ñ→n, …)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+/, "")
    .slice(0, 40)
    .replace(/-+$/, "");
}

/** "$7.000" (es-AR). Devuelve "" si el precio es null. */
export function price(n: number | null | undefined): string {
  if (n === null || n === undefined) return "";
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(n);
}

/** Normalización best-effort de un teléfono argentino a dígitos wa.me. */
export function toWaDigits(phone: string): string {
  let d = phone.replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("54")) return d;
  d = d.replace(/^0/, ""); // saca el 0 troncal
  d = d.replace(/^(\d{2,4})15/, "$1"); // saca el viejo "15" tras el código de área
  return "549" + d;
}

/** Link a WhatsApp con el mensaje prellenado.
 *
 *  ⚠️ NO volver a `wa.me`. Su redirect re-encodea el parámetro `text` por una
 *  capa latin-1/cp1252: todo carácter que no entra ahí (💈 👤 ✂️ 📅 📍 …) llega
 *  al chat como U+FFFD «�». Comprobado:
 *    GET wa.me/<n>?text=…%F0%9F%92%88  →  Location: …text=…%EF%BF%BD
 *  (por eso «¡» y «—», que sí existen en cp1252, sobrevivían y los emojis no).
 *
 *  `api.whatsapp.com/send` es EL MISMO destino al que wa.me redirige, pero sin
 *  ese salto intermedio: el UTF-8 llega intacto al deep link `whatsapp://send`.
 *  Los params `type` / `app_absent` replican la URL canónica de WhatsApp. */
export function waHref(number: string, text: string): string {
  const n = number.replace(/\D/g, "");
  return `https://api.whatsapp.com/send?phone=${n}&text=${encodeURIComponent(
    text,
  )}&type=phone_number&app_absent=0`;
}

/** Deep link a Google Maps para una búsqueda de dirección. */
export function mapsHref(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/** URL para el iframe embebido de Google Maps. */
export function mapsEmbed(query: string): string {
  return `https://www.google.com/maps?q=${encodeURIComponent(query)}&z=17&output=embed`;
}

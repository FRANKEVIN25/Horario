// Utilidades de tiempo. Todo el horario se maneja en "minutos desde medianoche"
// para evitar comparaciones de strings "HH:MM" y errores de zona horaria.

/** "08:30" -> 510. Devuelve null si el valor no es una hora válida. */
export function toMinutes(hhmm) {
  if (typeof hhmm !== "string") return null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

/** 510 -> "08:30". Acepta minutos > 24 h y los recorta al día. */
export function toHHMM(minutes) {
  const m = Math.max(0, Math.min(24 * 60, Math.round(minutes)));
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/** 135 -> "2 h 15 min" */
export function humanDuration(minutes) {
  const m = Math.round(minutes);
  const h = Math.floor(m / 60);
  const rest = m % 60;
  if (h === 0) return `${rest} min`;
  if (rest === 0) return `${h} h`;
  return `${h} h ${rest} min`;
}

export function minutesNow(date = new Date()) {
  return date.getHours() * 60 + date.getMinutes();
}

const LOCALE = "es-PE";

export function fmtClock(date) {
  return date.toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit", hour12: false });
}

export function fmtDateShort(date) {
  return date.toLocaleDateString(LOCALE, { day: "2-digit", month: "short" });
}

export function fmtDateLong(date) {
  return date.toLocaleDateString(LOCALE, { weekday: "long", day: "numeric", month: "long" });
}

/** "2026-09-01" en hora local (no UTC: toISOString desplazaría el día en Perú). */
export function toISODate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** Convierte "2026-09-01" + "23:59" a un Date local, sin sorpresas de UTC. */
export function parseLocalDateTime(isoDate, hhmm = "23:59") {
  const [y, m, d] = String(isoDate).split("-").map(Number);
  const mins = toMinutes(hhmm) ?? 23 * 60 + 59;
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d, Math.floor(mins / 60), mins % 60, 0, 0);
}

export function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

/** Días calendario completos entre dos fechas (ignora la hora). */
export function daysBetween(a, b) {
  return Math.round((startOfDay(b) - startOfDay(a)) / 86400000);
}

import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/**
 * Una URL con el valor de ejemplo todavía puesto es sintácticamente válida, así
 * que el cliente se crea sin quejarse y el fallo aparece mucho después como un
 * "Failed to fetch" al iniciar sesión, que parece un problema de internet.
 * Detectarlo aquí convierte eso en un mensaje que dice qué arreglar.
 */
function looksLikePlaceholder(value) {
  return !value || /x{4,}/i.test(value);
}

export const isSupabaseConfigured =
  Boolean(url && anonKey) && !looksLikePlaceholder(url) && !looksLikePlaceholder(anonKey);

export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;

/** URL a la que Supabase debe devolver al usuario tras confirmar correo o
 *  restablecer contraseña. Respeta el base path de GitHub Pages (/Horario/). */
export function authRedirectUrl() {
  return new URL(import.meta.env.BASE_URL, window.location.origin).href;
}

/** Traduce los errores de Supabase a algo que un humano entienda. */
export function humanError(error, fallback = "Algo salió mal. Intenta de nuevo.") {
  const msg = typeof error === "string" ? error : error?.message;
  if (!msg) return fallback;
  const table = [
    ["Invalid login credentials", "Correo o contraseña incorrectos."],
    ["User already registered", "Ya existe una cuenta con ese correo."],
    ["Password should be at least", "La contraseña debe tener al menos 8 caracteres."],
    ["Email not confirmed", "Confirma tu correo antes de iniciar sesión."],
    ["Unable to validate email address", "Ese correo no parece válido."],
    ["For security purposes", "Espera unos segundos antes de volver a intentarlo."],
    ["over_email_send_rate_limit", "Demasiados correos enviados. Espera un momento."],
    ["Failed to fetch", "Sin conexión con el servidor. Revisa tu internet."],
    ["JWT expired", "Tu sesión expiró. Vuelve a iniciar sesión."],
    ["new row violates row-level security", "No tienes permiso para guardar ahí."],
    ["courses_sin_duplicados_idx", "Ya tienes ese curso ese día y a esa hora."],
    ["duplicate key value", "Eso ya existe: no se puede guardar dos veces."],
  ];
  for (const [needle, human] of table) if (msg.includes(needle)) return human;
  return msg;
}

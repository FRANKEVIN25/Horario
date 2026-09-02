import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/** La app puede arrancar sin credenciales para mostrar un mensaje claro en vez
 *  de reventar con "Invalid URL" en la consola. */
export const isSupabaseConfigured = Boolean(url && anonKey);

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
  ];
  for (const [needle, human] of table) if (msg.includes(needle)) return human;
  return msg;
}

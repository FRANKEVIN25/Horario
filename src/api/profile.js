// Perfil y preferencias de estudio del usuario. Vive en `public.profiles`, una
// fila por cuenta, creada por trigger al registrarse.

import { supabase } from "../lib/supabase.js";

export const DEFAULT_PREFS = {
  displayName: "",
  timezone: "America/Lima",
  dayStartMin: 8 * 60,
  dayEndMin: 22 * 60,
  minFocusMin: 45,
  bufferMin: 15,
  studyOnSunday: false,
};

function toProfile(row) {
  return {
    id: row.id,
    displayName: row.display_name || "",
    timezone: row.timezone || DEFAULT_PREFS.timezone,
    dayStartMin: row.day_start_min ?? DEFAULT_PREFS.dayStartMin,
    dayEndMin: row.day_end_min ?? DEFAULT_PREFS.dayEndMin,
    minFocusMin: row.min_focus_min ?? DEFAULT_PREFS.minFocusMin,
    bufferMin: row.buffer_min ?? DEFAULT_PREFS.bufferMin,
    studyOnSunday: !!row.study_on_sunday,
  };
}

function toRow(patch) {
  const row = {};
  if ("displayName" in patch) row.display_name = patch.displayName.trim();
  if ("timezone" in patch) row.timezone = patch.timezone;
  if ("dayStartMin" in patch) row.day_start_min = Number(patch.dayStartMin);
  if ("dayEndMin" in patch) row.day_end_min = Number(patch.dayEndMin);
  if ("minFocusMin" in patch) row.min_focus_min = Number(patch.minFocusMin);
  if ("bufferMin" in patch) row.buffer_min = Number(patch.bufferMin);
  if ("studyOnSunday" in patch) row.study_on_sunday = !!patch.studyOnSunday;
  return row;
}

/**
 * Lee el perfil del usuario. Si el trigger no llegó a crearlo (cuenta anterior
 * a la migración, o alta por un proveedor que lo saltó), lo crea al vuelo en vez
 * de dejar la app sin preferencias.
 */
export async function getProfile(user) {
  const { data, error } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (error) throw error;
  if (data) return toProfile(data);

  const fallbackName =
    user.user_metadata?.display_name?.trim() || user.email?.split("@")[0] || "";
  const { data: created, error: insertError } = await supabase
    .from("profiles")
    .insert({ id: user.id, display_name: fallbackName })
    .select()
    .single();
  if (insertError) throw insertError;
  return toProfile(created);
}

export async function updateProfile(userId, patch) {
  const { data, error } = await supabase
    .from("profiles")
    .update(toRow(patch))
    .eq("id", userId)
    .select()
    .single();
  if (error) throw error;
  return toProfile(data);
}

/** Borra los cursos y tareas del usuario que llama (y solo los suyos). */
export async function resetWorkspace() {
  const { error } = await supabase.rpc("reset_my_workspace");
  if (error) throw error;
}

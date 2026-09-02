// Cliente del asistente. Habla con la Edge Function `ai-coach`, nunca con
// Gemini directamente: la clave vive en el servidor, no en este bundle.

import { supabase } from "../lib/supabase.js";
import { summarize } from "../lib/planner.js";
import { fmtClock, fmtDateLong, humanDuration } from "../lib/time.js";
import { statusOf } from "../lib/tasks.js";

/**
 * Arma el contexto que acompaña a cada pregunta.
 *
 * Todo lo que va aquí está calculado por lib/planner.js sobre los datos reales
 * del usuario. El modelo no calcula horarios: los explica.
 */
export function buildContext({ profile, courses, tasks, slots, plan, now }) {
  const base = summarize({ slots, plan, courses, tasks });

  return {
    nombre: profile.displayName || "",
    ahora: {
      fecha: fmtDateLong(now),
      hora: fmtClock(now),
    },
    preferencias: {
      jornada: `${Math.floor(profile.dayStartMin / 60)}:00 a ${Math.floor(profile.dayEndMin / 60)}:00`,
      bloqueMinimo: humanDuration(profile.minFocusMin),
      estudiaDomingos: profile.studyOnSunday,
    },
    horario: courses.map((c) => ({
      curso: c.name,
      dia: c.day,
      desde: c.start,
      hasta: c.end,
      lugar: c.location || undefined,
    })),
    tareas: tasks
      .filter((t) => !t.done)
      .map((t) => ({
        titulo: t.title,
        curso: t.course || undefined,
        vence: `${t.dueDate} ${t.dueTime}`,
        prioridad: t.priority,
        duracionEstimada: humanDuration(t.estimateMin),
        estado: statusOf(t, now),
      })),
    ...base,
  };
}

/**
 * Envía la conversación y devuelve la respuesta del asistente.
 * `messages` va en orden cronológico; el último debe ser del usuario.
 */
export async function askAssistant(messages, context) {
  const { data, error } = await supabase.functions.invoke("ai-coach", {
    body: { messages, context },
  });

  if (error) {
    // supabase-js envuelve los errores HTTP: el mensaje útil está en el cuerpo.
    let detail = "";
    try {
      detail = (await error.context?.json())?.error ?? "";
    } catch {
      /* la respuesta no traía JSON */
    }
    throw new Error(detail || "No pudimos contactar con el asistente.");
  }

  if (data?.error) throw new Error(data.error);
  if (!data?.text) throw new Error("El asistente devolvió una respuesta vacía.");

  return data.text;
}

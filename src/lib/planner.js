// Motor de planificación.
//
// Todo aquí es determinista y sin dependencias de React ni de la red: dadas las
// mismas clases, tareas y preferencias, siempre sale el mismo plan. El asistente
// del bloque 5 no inventa horarios — recibe esta salida como contexto y solo la
// explica en lenguaje natural.

import { DAY_LABELS, dayKeyFromDate } from "./constants.js";
import { dueDateOf } from "./tasks.js";
import { addDays, humanDuration, startOfDay, toHHMM, toISODate, toMinutes } from "./time.js";

/** Fusiona intervalos [inicio, fin) solapados o pegados en una lista ordenada. */
function mergeIntervals(intervals) {
  const sorted = [...intervals].sort((a, b) => a.start - b.start);
  const out = [];
  for (const it of sorted) {
    const last = out[out.length - 1];
    if (last && it.start <= last.end) last.end = Math.max(last.end, it.end);
    else out.push({ ...it });
  }
  return out;
}

/**
 * Huecos libres de los próximos `days` días.
 *
 * Un hueco solo cuenta si cae dentro de la jornada declarada por el usuario, no
 * choca con ninguna clase (dejando su descanso a cada lado) y dura al menos su
 * bloque mínimo de concentración. Los huecos de hoy empiezan a la hora actual,
 * no a la hora de inicio de la jornada: no sirve proponer las 8 a. m. si son
 * las 4 de la tarde.
 */
export function findFreeSlots(courses, profile, now = new Date(), days = 7) {
  const { dayStartMin, dayEndMin, minFocusMin, bufferMin, studyOnSunday } = profile;
  const slots = [];
  const today = startOfDay(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();

  for (let offset = 0; offset < days; offset++) {
    const date = addDays(today, offset);
    const dayKey = dayKeyFromDate(date);
    if (dayKey === "DOM" && !studyOnSunday) continue;

    const windowStart = offset === 0 ? Math.max(dayStartMin, nowMin) : dayStartMin;
    if (windowStart >= dayEndMin) continue;

    // Cada clase bloquea su horario más el descanso a ambos lados.
    const busy = mergeIntervals(
      courses
        .filter((c) => c.day === dayKey)
        .map((c) => ({ start: toMinutes(c.start), end: toMinutes(c.end) }))
        .filter((iv) => iv.start !== null && iv.end !== null)
        .map((iv) => ({ start: iv.start - bufferMin, end: iv.end + bufferMin })),
    );

    let cursor = windowStart;
    for (const block of busy) {
      if (block.end <= cursor) continue;
      if (block.start > cursor) {
        pushSlot(slots, date, dayKey, cursor, Math.min(block.start, dayEndMin), minFocusMin, offset);
      }
      cursor = Math.max(cursor, block.end);
      if (cursor >= dayEndMin) break;
    }
    if (cursor < dayEndMin) pushSlot(slots, date, dayKey, cursor, dayEndMin, minFocusMin, offset);
  }

  return slots;
}

function pushSlot(slots, date, dayKey, startMin, endMin, minFocusMin, offset) {
  const minutes = endMin - startMin;
  if (minutes < minFocusMin) return;
  slots.push({
    date: toISODate(date),
    day: dayKey,
    dayLabel: DAY_LABELS[dayKey],
    offset, // 0 = hoy, 1 = mañana…
    startMin,
    endMin,
    minutes,
    start: toHHMM(startMin),
    end: toHHMM(endMin),
    label: `${DAY_LABELS[dayKey]} ${toHHMM(startMin)}–${toHHMM(endMin)} (${humanDuration(minutes)})`,
  });
}

/**
 * Carga de cada día del rango: minutos de clase y minutos libres.
 *
 * Recorre el rango de fechas en vez de derivarlo de los huecos, porque un día
 * sin ningún hueco libre (jornada llena) desaparecía del resumen justo cuando
 * era el más importante de mostrar.
 */
export function loadByDay(courses, slots, now = new Date(), days = 7) {
  const today = startOfDay(now);
  const out = [];

  for (let offset = 0; offset < days; offset++) {
    const date = addDays(today, offset);
    const iso = toISODate(date);
    const dayKey = dayKeyFromDate(date);

    const classMin = courses
      .filter((c) => c.day === dayKey)
      .reduce((sum, c) => {
        const start = toMinutes(c.start);
        const end = toMinutes(c.end);
        return start === null || end === null ? sum : sum + (end - start);
      }, 0);

    const daySlots = slots.filter((s) => s.date === iso);

    out.push({
      date: iso,
      day: dayKey,
      dayLabel: DAY_LABELS[dayKey],
      offset,
      classMin,
      freeMin: daySlots.reduce((sum, s) => sum + s.minutes, 0),
      slots: daySlots.length,
    });
  }

  return out;
}

/**
 * Urgencia de una tarea: cuanto más cerca el plazo y más alta la prioridad,
 * antes se planifica. Se usa solo para ordenar, así que la escala es arbitraria
 * mientras sea monótona.
 */
const PRIORITY_WEIGHT = { Alta: 3, Media: 2, Baja: 1 };

function urgencyScore(task, now) {
  const due = dueDateOf(task);
  if (!due) return 0;
  const hoursLeft = Math.max(0.5, (due - now) / 3600000);
  return (PRIORITY_WEIGHT[task.priority] ?? 2) / hoursLeft;
}

/**
 * Reparte las tareas pendientes en los huecos libres.
 *
 * Estrategia: las más urgentes primero, y cada una en los huecos más tempranos
 * que quepan antes de su fecha límite. Una tarea larga se parte en varios
 * bloques en vez de descartarse. Lo que no entra sale en `atRisk` con el motivo,
 * porque callarlo sería peor que avisar.
 */
export function buildPlan(tasks, slots, now = new Date()) {
  const pending = tasks.filter((t) => !t.done && dueDateOf(t));
  const ordered = [...pending].sort((a, b) => urgencyScore(b, now) - urgencyScore(a, now));

  // Copia mutable de la capacidad de cada hueco.
  const capacity = slots.map((s) => ({ ...s, remaining: s.minutes, cursor: s.startMin }));
  const sessions = [];
  const atRisk = [];

  for (const task of ordered) {
    const due = dueDateOf(task);
    let left = task.estimateMin || 60;
    const placed = [];

    for (const slot of capacity) {
      if (left <= 0) break;
      if (slot.remaining <= 0) continue;
      // El bloque tiene que terminar antes del plazo, no solo empezar antes.
      const slotStart = new Date(`${slot.date}T00:00:00`);
      slotStart.setMinutes(slot.cursor);
      if (slotStart >= due) continue;

      const minutesUntilDue = Math.floor((due - slotStart) / 60000);
      const chunk = Math.min(left, slot.remaining, minutesUntilDue);
      if (chunk < 15) continue; // una sesión de menos de 15 min no ayuda a nadie

      placed.push({
        taskId: task.id,
        title: task.title,
        course: task.course,
        priority: task.priority,
        date: slot.date,
        day: slot.day,
        dayLabel: slot.dayLabel,
        offset: slot.offset,
        start: toHHMM(slot.cursor),
        end: toHHMM(slot.cursor + chunk),
        minutes: chunk,
      });

      slot.cursor += chunk;
      slot.remaining -= chunk;
      left -= chunk;
    }

    if (left > 0) {
      atRisk.push({
        taskId: task.id,
        title: task.title,
        priority: task.priority,
        missingMin: left,
        reason:
          placed.length === 0
            ? "No queda ningún hueco libre antes de su fecha límite."
            : `Solo caben ${humanDuration((task.estimateMin || 60) - left)} de ${humanDuration(task.estimateMin || 60)} antes del plazo.`,
      });
    }
    sessions.push(...placed);
  }

  sessions.sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));

  return {
    sessions,
    atRisk,
    totalFreeMin: slots.reduce((sum, s) => sum + s.minutes, 0),
    plannedMin: sessions.reduce((sum, s) => sum + s.minutes, 0),
    pendingCount: pending.length,
  };
}

/** Resumen compacto para pasarle al asistente como contexto (bloque 5). */
export function summarize({ slots, plan, courses, tasks }) {
  return {
    huecosLibres: slots.map((s) => ({
      dia: s.dayLabel,
      fecha: s.date,
      desde: s.start,
      hasta: s.end,
      minutos: s.minutes,
    })),
    plan: plan.sessions.map((s) => ({
      tarea: s.title,
      dia: s.dayLabel,
      fecha: s.date,
      desde: s.start,
      hasta: s.end,
      minutos: s.minutes,
    })),
    enRiesgo: plan.atRisk.map((r) => ({ tarea: r.title, motivo: r.reason })),
    totalLibreMin: plan.totalFreeMin,
    totalPlanificadoMin: plan.plannedMin,
    cursos: courses.length,
    tareasPendientes: tasks.filter((t) => !t.done).length,
  };
}

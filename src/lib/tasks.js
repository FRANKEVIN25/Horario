// Reglas de dominio de las tareas: cuándo vence, en qué estado está y cómo se
// describe ese estado en palabras.

import { parseLocalDateTime, fmtClock, fmtDateShort, daysBetween } from "./time.js";

export const STATUS = {
  VENCIDA: "vencida",
  URGENTE: "urgente",
  PROXIMA: "proxima",
  NORMAL: "normal",
  HECHA: "hecha",
};

export const STATUS_LABEL = {
  vencida: "Vencida",
  urgente: "Urgente",
  proxima: "Próxima",
  normal: "Planificada",
  hecha: "Hecha",
};

const HOUR = 3600000;
const DAY = 24 * HOUR;

/** Fecha límite como Date local. Devuelve null si la fila está corrupta, para que
 *  la UI pueda degradar con gracia en vez de renderizar "Invalid Date". */
export function dueDateOf(task) {
  return parseLocalDateTime(task.dueDate, task.dueTime || "23:59");
}

export function statusOf(task, now = new Date()) {
  if (task.done) return STATUS.HECHA;
  const due = dueDateOf(task);
  if (!due) return STATUS.NORMAL;
  const diff = due - now;
  if (diff < 0) return STATUS.VENCIDA;
  if (diff <= DAY) return STATUS.URGENTE;
  if (diff <= 3 * DAY) return STATUS.PROXIMA;
  return STATUS.NORMAL;
}

/** Texto corto y humano del plazo: "En 40 min", "Mañana · 23:59", "En 5 días". */
export function relativeLabel(task, now = new Date()) {
  const due = dueDateOf(task);
  if (!due) return "Sin fecha válida";
  if (task.done) return `Vencía ${fmtDateShort(due)}`;

  const diff = due - now;
  const calendarDays = daysBetween(now, due);

  if (diff < 0) {
    const abs = -diff;
    if (abs < HOUR) return `Vencida hace ${Math.round(abs / 60000)} min`;
    if (abs < DAY) return `Vencida hace ${Math.round(abs / HOUR)} h`;
    return `Vencida hace ${-calendarDays} d`;
  }
  if (diff < HOUR) return `En ${Math.max(1, Math.round(diff / 60000))} min`;
  if (calendarDays === 0) return `Hoy · ${fmtClock(due)}`;
  if (calendarDays === 1) return `Mañana · ${fmtClock(due)}`;
  if (calendarDays <= 7) return `En ${calendarDays} días`;
  return fmtDateShort(due);
}

/** Pendientes primero y, dentro de cada grupo, por fecha límite ascendente. */
export function sortTasks(tasks) {
  return [...tasks].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    const da = dueDateOf(a);
    const db = dueDateOf(b);
    if (!da) return 1;
    if (!db) return -1;
    return da - db;
  });
}

/** Tareas que merecen aparecer en el panel de alertas. */
export function upcomingTasks(tasks, now = new Date(), limit = 8) {
  const relevant = new Set([STATUS.VENCIDA, STATUS.URGENTE, STATUS.PROXIMA]);
  return sortTasks(tasks)
    .filter((t) => !t.done && relevant.has(statusOf(t, now)))
    .slice(0, limit);
}

export function taskCounters(tasks, now = new Date()) {
  let pendientes = 0, vencidas = 0, urgentes = 0, hechas = 0;
  for (const t of tasks) {
    const s = statusOf(t, now);
    if (s === STATUS.HECHA) hechas++;
    else {
      pendientes++;
      if (s === STATUS.VENCIDA) vencidas++;
      else if (s === STATUS.URGENTE) urgentes++;
    }
  }
  return { pendientes, vencidas, urgentes, hechas, total: tasks.length };
}

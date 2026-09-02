// Reglas del horario: validación, rango visible de la rejilla y reparto de
// bloques que se solapan en columnas paralelas.

import { toMinutes } from "./time.js";
import { DAYS, DAY_INDEX, DEFAULT_VISIBLE_DAYS, MIN_HOUR, MAX_HOUR } from "./constants.js";

/** Valida un curso del formulario. Devuelve { ok } o { ok:false, error }. */
export function validateCourse(course) {
  const name = (course.name || "").trim();
  if (!name) return { ok: false, error: "Ponle un nombre al curso." };
  if (!DAYS.includes(course.day)) return { ok: false, error: "Elige un día válido." };

  const start = toMinutes(course.start);
  const end = toMinutes(course.end);
  if (start === null || end === null) return { ok: false, error: "Las horas deben tener el formato HH:MM." };
  if (end <= start) return { ok: false, error: "La hora de fin debe ser posterior a la de inicio." };
  if (end - start < 15) return { ok: false, error: "El bloque debe durar al menos 15 minutos." };

  return { ok: true };
}

/** Cursos del mismo día que chocan con `course` (excluyéndolo a él mismo). */
export function findConflicts(course, courses) {
  const start = toMinutes(course.start);
  const end = toMinutes(course.end);
  if (start === null || end === null) return [];
  return courses.filter(
    (c) =>
      c.id !== course.id &&
      c.day === course.day &&
      toMinutes(c.start) < end &&
      toMinutes(c.end) > start,
  );
}

/** Días que la rejilla debe mostrar: los seis de siempre más el domingo si el
 *  usuario agendó algo ese día. */
export function visibleDays(courses) {
  const used = new Set(courses.map((c) => c.day));
  const days = DEFAULT_VISIBLE_DAYS.filter((d) => DAYS.includes(d));
  if (used.has("DOM")) days.push("DOM");
  return days;
}

/** Rango horario de la rejilla. Se expande para que ningún curso quede recortado
 *  (el bug original: END_HOUR fijo en 21 cortaba cualquier clase más tarde). */
export function gridRange(courses) {
  let min = MIN_HOUR * 60;
  let max = MAX_HOUR * 60;
  for (const c of courses) {
    const s = toMinutes(c.start);
    const e = toMinutes(c.end);
    if (s !== null) min = Math.min(min, s);
    if (e !== null) max = Math.max(max, e);
  }
  return {
    startHour: Math.floor(min / 60),
    endHour: Math.ceil(max / 60),
  };
}

/**
 * Reparte los cursos de un día en columnas para que los solapes no se tapen.
 * Devuelve cada curso con { lane, lanes, startMin, endMin }: `lane` es la
 * columna que ocupa y `lanes` cuántas columnas comparte su grupo de solape.
 */
export function layoutDay(courses) {
  const items = courses
    .map((c) => ({ course: c, startMin: toMinutes(c.start), endMin: toMinutes(c.end) }))
    .filter((it) => it.startMin !== null && it.endMin !== null && it.endMin > it.startMin)
    .sort((a, b) => a.startMin - b.startMin || a.endMin - b.endMin);

  const placed = [];
  let cluster = [];      // bloques solapados entre sí, directa o transitivamente
  let clusterLanes = 0;
  let clusterEnd = -1;

  const flush = () => {
    for (const it of cluster) it.lanes = clusterLanes;
    placed.push(...cluster);
    cluster = [];
    clusterLanes = 0;
    clusterEnd = -1;
  };

  for (const it of items) {
    if (cluster.length && it.startMin >= clusterEnd) flush();

    // primera columna libre en este instante
    const busy = new Set(cluster.filter((o) => o.endMin > it.startMin).map((o) => o.lane));
    let lane = 0;
    while (busy.has(lane)) lane++;
    it.lane = lane;

    cluster.push(it);
    clusterLanes = Math.max(clusterLanes, lane + 1);
    clusterEnd = Math.max(clusterEnd, it.endMin);
  }
  if (cluster.length) flush();

  return placed.map((it) => ({ ...it.course, lane: it.lane, lanes: it.lanes, startMin: it.startMin, endMin: it.endMin }));
}

/** Ordena cursos por día y hora (la BD ordenaba `day` como texto: JUE < LUN < MAR…). */
export function sortCourses(courses) {
  return [...courses].sort(
    (a, b) => (DAY_INDEX[a.day] ?? 99) - (DAY_INDEX[b.day] ?? 99) || (toMinutes(a.start) ?? 0) - (toMinutes(b.start) ?? 0),
  );
}

/**
 * Qué está pasando ahora y qué viene después.
 *
 * `next` mira más allá del día actual: si ya terminaron las clases de hoy,
 * devuelve la primera de los próximos días para que la tarjeta nunca quede
 * vacía a media semana.
 */
export function currentAndNext(courses, now) {
  const todayIdx = now.getDay() === 0 ? 6 : now.getDay() - 1;
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const withTimes = courses
    .map((c) => ({ ...c, startMin: toMinutes(c.start), endMin: toMinutes(c.end) }))
    .filter((c) => c.startMin !== null && c.endMin !== null && DAY_INDEX[c.day] !== undefined);

  const current =
    withTimes.find((c) => DAY_INDEX[c.day] === todayIdx && c.startMin <= nowMin && c.endMin > nowMin) || null;

  // Distancia en minutos desde ahora hasta el inicio del curso, dando la vuelta
  // a la semana si hace falta.
  const minutesUntil = (c) => {
    const dayDelta = (DAY_INDEX[c.day] - todayIdx + 7) % 7;
    const delta = dayDelta * 1440 + c.startMin - nowMin;
    return delta <= 0 ? delta + 7 * 1440 : delta;
  };

  const upcoming = withTimes
    .filter((c) => c !== current)
    .map((c) => ({ course: c, in: minutesUntil(c) }))
    .sort((a, b) => a.in - b.in);

  return {
    current,
    next: upcoming[0]?.course ?? null,
    minutesToNext: upcoming[0]?.in ?? null,
    minutesLeft: current ? current.endMin - nowMin : null,
  };
}

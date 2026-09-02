// Dominio compartido: días de la semana, rejilla horaria y paleta de cursos.

export const DAYS = ["LUN", "MAR", "MIE", "JUE", "VIE", "SAB", "DOM"];

/** Días visibles en la rejilla. El domingo existe en el modelo pero se oculta
 *  salvo que el usuario tenga algo agendado ese día. */
export const DEFAULT_VISIBLE_DAYS = ["LUN", "MAR", "MIE", "JUE", "VIE", "SAB"];

export const DAY_LABELS = {
  LUN: "Lunes",
  MAR: "Martes",
  MIE: "Miércoles",
  JUE: "Jueves",
  VIE: "Viernes",
  SAB: "Sábado",
  DOM: "Domingo",
};

export const DAY_SHORT = {
  LUN: "Lun", MAR: "Mar", MIE: "Mié", JUE: "Jue", VIE: "Vie", SAB: "Sáb", DOM: "Dom",
};

/** Índice de cada día (0 = lunes), para ordenar y para mapear con Date.getDay(). */
export const DAY_INDEX = Object.fromEntries(DAYS.map((d, i) => [d, i]));

/** Date.getDay() es 0=domingo. Lo convertimos al índice de DAYS. */
export function dayKeyFromDate(date) {
  const js = date.getDay();
  return DAYS[js === 0 ? 6 : js - 1];
}

export const PRIORITIES = ["Alta", "Media", "Baja"];

/** Rejilla: horas mínimas visibles; se expande si el usuario tiene cursos fuera. */
export const MIN_HOUR = 7;
export const MAX_HOUR = 22;
export const HOUR_PX = 64;

/** Paleta por curso. Cada entrada define su versión clara y oscura vía tokens CSS. */
export const PALETTE = [
  { name: "indigo",  bg: "var(--c-indigo-bg)",  border: "var(--c-indigo-br)",  text: "var(--c-indigo-fg)" },
  { name: "teal",    bg: "var(--c-teal-bg)",    border: "var(--c-teal-br)",    text: "var(--c-teal-fg)" },
  { name: "amber",   bg: "var(--c-amber-bg)",   border: "var(--c-amber-br)",   text: "var(--c-amber-fg)" },
  { name: "rose",    bg: "var(--c-rose-bg)",    border: "var(--c-rose-br)",    text: "var(--c-rose-fg)" },
  { name: "violet",  bg: "var(--c-violet-bg)",  border: "var(--c-violet-br)",  text: "var(--c-violet-fg)" },
  { name: "sky",     bg: "var(--c-sky-bg)",     border: "var(--c-sky-br)",     text: "var(--c-sky-fg)" },
  { name: "green",   bg: "var(--c-green-bg)",   border: "var(--c-green-br)",   text: "var(--c-green-fg)" },
  { name: "orange",  bg: "var(--c-orange-bg)",  border: "var(--c-orange-br)",  text: "var(--c-orange-fg)" },
];
/** Asigna un color a cada curso. Se ordena por nombre antes de repartir la paleta
 *  para que el color no dependa del orden en que llegan las filas de la BD y para
 *  que dos cursos distintos no colisionen mientras haya colores libres. */
export function buildCourseColors(courses) {
  const names = [...new Set(courses.map((c) => c.name))].sort((a, b) => a.localeCompare(b, "es"));
  return Object.fromEntries(names.map((n, i) => [n, PALETTE[i % PALETTE.length]]));
}

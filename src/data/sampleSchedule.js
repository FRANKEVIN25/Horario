/**
 * Horario de ejemplo. NO se carga automáticamente: un usuario nuevo entra a un
 * espacio vacío y solo lo importa si pulsa "Cargar horario de ejemplo".
 * (Antes se insertaba en cada cuenta nueva, así que cualquier persona que se
 * registrara heredaba los cursos de otro.)
 */
export const SAMPLE_COURSES = [
  { name: "Proyectos de Ingeniería II",        day: "LUN", start: "07:00", end: "10:00", location: "Campus Central · A3-113" },
  { name: "Computación Paralela y Distribuida", day: "LUN", start: "13:00", end: "16:00", location: "Centro Renal Oncológico · 503" },
  { name: "Proyectos de Ingeniería II",        day: "MAR", start: "07:00", end: "10:00", location: "Campus Central · A3-113" },
  { name: "Análisis y Diseño de Algoritmos",   day: "MAR", start: "10:00", end: "13:00", location: "Campus Central · Aula A-201" },
  { name: "Inglés 3",                          day: "MAR", start: "17:00", end: "19:00", location: "Virtual" },
  { name: "Computación Paralela y Distribuida", day: "MIE", start: "07:00", end: "09:00", location: "Campus Central · A1-111" },
  { name: "Gestión de Proyectos de Software",  day: "MIE", start: "16:00", end: "18:00", location: "" },
  { name: "Inglés 3",                          day: "JUE", start: "17:00", end: "19:00", location: "Virtual" },
  { name: "Proyectos de Ingeniería II",        day: "VIE", start: "08:00", end: "10:00", location: "" },
  { name: "Human-Centered Design",             day: "VIE", start: "15:00", end: "18:00", location: "Campus La Molina · Lab. Simulación 2" },
  { name: "Análisis y Diseño de Algoritmos",   day: "SAB", start: "07:00", end: "09:00", location: "Campus La Molina · Lab. Simulación 2" },
  { name: "Human-Centered Design",             day: "SAB", start: "11:00", end: "13:00", location: "Campus Miraflores · Aula 102" },
  { name: "Gestión de Proyectos de Software",  day: "SAB", start: "19:00", end: "21:00", location: "" },
];

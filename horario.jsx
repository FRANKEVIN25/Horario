import { useState, useEffect, useMemo } from "react";
import { Plus, X, Trash2, MapPin, Bell, CheckCircle2, Circle, LogOut } from "lucide-react";
import { supabase } from "./supabaseClient.js";
import Auth from "./Auth.jsx";
import { fetchCourses, insertCourse, updateCourse, deleteCourseRow, insertCoursesBulk, fetchTasks, insertTask, updateTaskDone, deleteTaskRow } from "./db.js";

const DAYS = ["LUN", "MAR", "MIE", "JUE", "VIE", "SAB"];
const DAY_LABELS = { LUN: "Lunes", MAR: "Martes", MIE: "Miércoles", JUE: "Jueves", VIE: "Viernes", SAB: "Sábado" };
const START_HOUR = 7;
const END_HOUR = 21;
const HOUR_PX = 64;
const HOURS = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => START_HOUR + i);

const UI = {
  bg: "#F5F6FA",
  panel: "#FFFFFF",
  ink: "#1C2333",
  inkSoft: "#6B7280",
  border: "#E4E6EE",
  primary: "#3B4278",
  primarySoft: "#EEF0FA",
  accent: "#E8593B",
  accentSoft: "#FDEDE8",
};

const PALETTE = [
  { bg: "#E7E9FB", text: "#3B4278", border: "#C7CBF2" },
  { bg: "#DEF3EF", text: "#0F766E", border: "#B7E4DC" },
  { bg: "#FDF0DA", text: "#92610E", border: "#F5D9A0" },
  { bg: "#FCE4E7", text: "#9F1D3C", border: "#F6BFC8" },
  { bg: "#EFE3FB", text: "#5B21A6", border: "#D9C2F0" },
  { bg: "#DFF3FA", text: "#0E6E8C", border: "#B9E4F0" },
  { bg: "#E1F5E9", text: "#157347", border: "#BEE8CE" },
  { bg: "#FDE7D8", text: "#9A4B12", border: "#F7C9A6" },
];

const seedCourses = [
  { id: "c1", name: "Proyectos de Ingeniería II", day: "LUN", start: "07:00", end: "10:00", location: "Campus Central · A3-113" },
  { id: "c2", name: "Computación Paralela y Distribuida", day: "LUN", start: "13:00", end: "16:00", location: "Centro Renal Oncológico · 503" },
  { id: "c3", name: "Proyectos de Ingeniería II", day: "MAR", start: "07:00", end: "10:00", location: "Campus Central · A3-113" },
  { id: "c4", name: "Análisis y Diseño de Algoritmos", day: "MAR", start: "10:00", end: "13:00", location: "Campus Central · Aula A-201" },
  { id: "c5", name: "Inglés 3", day: "MAR", start: "17:00", end: "19:00", location: "Virtual" },
  { id: "c6", name: "Computación Paralela y Distribuida", day: "MIE", start: "07:00", end: "09:00", location: "Campus Central · A1-111" },
  { id: "c7", name: "Gestión de Proyectos de Software", day: "MIE", start: "16:00", end: "18:00", location: "" },
  { id: "c8", name: "Inglés 3", day: "JUE", start: "17:00", end: "19:00", location: "Virtual" },
  { id: "c9", name: "Proyectos de Ingeniería II", day: "VIE", start: "08:00", end: "10:00", location: "" },
  { id: "c10", name: "Human-Centered Design", day: "VIE", start: "15:00", end: "18:00", location: "Campus La Molina · Lab. Simulación 2" },
  { id: "c11", name: "Análisis y Diseño de Algoritmos", day: "SAB", start: "07:00", end: "09:00", location: "Campus La Molina · Lab. Simulación 2" },
  { id: "c12", name: "Human-Centered Design", day: "SAB", start: "11:00", end: "13:00", location: "Campus Miraflores · Aula 102" },
  { id: "c13", name: "Gestión de Proyectos de Software", day: "SAB", start: "19:00", end: "21:00", location: "" },
];

function timeToMin(t) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}
function minutesFromStart(t) {
  return timeToMin(t) - START_HOUR * 60;
}
function fmtTime(d) {
  return d.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", hour12: false });
}
function fmtDateShort(d) {
  return d.toLocaleDateString("es-PE", { day: "2-digit", month: "short" });
}

function dueDateOf(task) {
  return new Date(`${task.dueDate}T${task.dueTime || "23:59"}`);
}

function statusOf(task, now) {
  if (task.done) return "hecha";
  const diff = dueDateOf(task) - now;
  if (diff < 0) return "vencida";
  if (diff <= 24 * 3600 * 1000) return "urgente";
  if (diff <= 3 * 24 * 3600 * 1000) return "proxima";
  return "normal";
}

const STATUS_STYLE = {
  vencida: { bg: "#FBEAEA", text: "#B3261E" },
  urgente: { bg: "#FEF1E8", text: "#C2410C" },
  proxima: { bg: "#FEF7E0", text: "#8A6D0E" },
  normal: { bg: "#F1F3F6", text: "#475569" },
  hecha: { bg: "#EFF6F1", text: "#6B8E7C" },
};

function relativeLabel(task, now) {
  const due = dueDateOf(task);
  const diff = due - now;
  const abs = Math.abs(diff);
  const mins = Math.round(abs / 60000);
  const hours = Math.round(abs / 3600000);
  const days = Math.round(abs / 86400000);
  if (task.done) return `Vencía ${fmtDateShort(due)}`;
  if (diff < 0) return hours < 24 ? `Vencida hace ${hours} h` : `Vencida hace ${days} d`;
  if (mins < 60) return `En ${mins} min`;
  if (hours < 24) return `Hoy · ${fmtTime(due)}`;
  if (days === 1) return `Mañana · ${fmtTime(due)}`;
  if (days <= 7) return `En ${days} días`;
  return fmtDateShort(due);
}

export default function App() {
  const [session, setSession] = useState(undefined); // undefined = comprobando, null = sin sesión

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  if (session === undefined) {
    return (
      <div style={{ background: "#F5F6FA", minHeight: "100vh", color: "#6B7280" }} className="w-full flex items-center justify-center text-sm">
        Cargando…
      </div>
    );
  }
  if (!session) return <Auth />;
  return <Bitacora session={session} />;
}

function Bitacora({ session }) {
  const [courses, setCourses] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [now, setNow] = useState(new Date());
  const [courseModal, setCourseModal] = useState(null);
  const [taskForm, setTaskForm] = useState({ title: "", dueDate: "", dueTime: "23:59", course: "", priority: "Media" });

  useEffect(() => {
    (async () => {
      try {
        let [c, t] = await Promise.all([fetchCourses(), fetchTasks()]);
        // Primera vez que este usuario entra: precarga el horario de ejemplo.
        if (c.length === 0 && !session.user.user_metadata?.seeded) {
          c = await insertCoursesBulk(seedCourses);
          await supabase.auth.updateUser({ data: { seeded: true } });
        }
        setCourses(c);
        setTasks(t);
      } catch (err) {
        setLoadError(err.message || "No se pudo cargar tu información.");
      } finally {
        setLoaded(true);
      }
    })();
    const id = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(id);
  }, [session.user.id]);

  const courseColors = useMemo(() => {
    const map = {};
    let i = 0;
    courses.forEach((c) => {
      if (!(c.name in map)) {
        map[c.name] = PALETTE[i % PALETTE.length];
        i++;
      }
    });
    return map;
  }, [courses]);

  const uniqueCourseNames = useMemo(() => {
    const seen = new Set();
    const out = [];
    courses.forEach((c) => {
      if (!seen.has(c.name)) {
        seen.add(c.name);
        out.push(c.name);
      }
    });
    return out;
  }, [courses]);

  const todayIdx = (() => {
    const d = now.getDay();
    return d === 0 ? -1 : d - 1;
  })();

  const nowTop = ((now.getHours() * 60 + now.getMinutes() - START_HOUR * 60) / 60) * HOUR_PX;
  const showNowLine = todayIdx >= 0 && now.getHours() >= START_HOUR && now.getHours() < END_HOUR;

  async function saveCourse(form) {
    try {
      if (form.id) {
        const saved = await updateCourse(form.id, form);
        setCourses((prev) => prev.map((c) => (c.id === saved.id ? saved : c)));
      } else {
        const saved = await insertCourse(form);
        setCourses((prev) => [...prev, saved]);
      }
      setCourseModal(null);
    } catch (err) {
      setLoadError(err.message || "No se pudo guardar el curso.");
    }
  }
  async function deleteCourse(id) {
    try {
      await deleteCourseRow(id);
      setCourses((prev) => prev.filter((c) => c.id !== id));
      setCourseModal(null);
    } catch (err) {
      setLoadError(err.message || "No se pudo eliminar el curso.");
    }
  }
  async function addTask(e) {
    e.preventDefault();
    if (!taskForm.title.trim() || !taskForm.dueDate) return;
    try {
      const saved = await insertTask({
        title: taskForm.title.trim(),
        dueDate: taskForm.dueDate,
        dueTime: taskForm.dueTime || "23:59",
        course: taskForm.course,
        priority: taskForm.priority,
      });
      setTasks((prev) => [...prev, saved]);
      setTaskForm({ title: "", dueDate: "", dueTime: "23:59", course: "", priority: "Media" });
    } catch (err) {
      setLoadError(err.message || "No se pudo guardar la tarea.");
    }
  }
  async function toggleTask(id) {
    const target = tasks.find((t) => t.id === id);
    if (!target) return;
    const nextDone = !target.done;
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: nextDone } : t)));
    try {
      await updateTaskDone(id, nextDone);
    } catch (err) {
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !nextDone } : t)));
      setLoadError(err.message || "No se pudo actualizar la tarea.");
    }
  }
  async function deleteTask(id) {
    const prevTasks = tasks;
    setTasks((prev) => prev.filter((t) => t.id !== id));
    try {
      await deleteTaskRow(id);
    } catch (err) {
      setTasks(prevTasks);
      setLoadError(err.message || "No se pudo eliminar la tarea.");
    }
  }
  async function signOut() {
    await supabase.auth.signOut();
  }

  const sortedTasks = useMemo(() => {
    return [...tasks].sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      return dueDateOf(a) - dueDateOf(b);
    });
  }, [tasks]);

  const urgentTasks = useMemo(() => {
    return sortedTasks.filter((t) => !t.done && ["vencida", "urgente", "proxima"].includes(statusOf(t, now))).slice(0, 7);
  }, [sortedTasks, now]);

  const priorityDot = { Alta: "#B3261E", Media: "#C2410C", Baja: "#8891A8" };

  return (
    <div style={{ background: UI.bg, minHeight: "100%", color: UI.ink, fontFamily: "'Inter', sans-serif" }} className="w-full p-3 sm:p-5">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap');
        .font-display { font-family: 'Space Grotesk', sans-serif; }
        .font-mono { font-family: 'IBM Plex Mono', monospace; }
      `}</style>

      <header className="flex items-center justify-between mb-4 sm:mb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold">Bitácora</h1>
          <p className="text-sm" style={{ color: UI.inkSoft }}>tu semana, en orden</p>
        </div>
        <div className="flex items-start gap-3">
          <div className="text-right">
            <div className="font-mono text-lg sm:text-xl" style={{ color: UI.primary }}>{fmtTime(now)}</div>
            <div className="text-xs capitalize" style={{ color: UI.inkSoft }}>
              {now.toLocaleDateString("es-PE", { weekday: "long", day: "numeric", month: "long" })}
            </div>
          </div>
          <button
            onClick={signOut}
            title={`Cerrar sesión (${session.user.email})`}
            className="flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg mt-0.5"
            style={{ background: UI.primarySoft, color: UI.primary }}
          >
            <LogOut size={13} />
            <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
      </header>

      {loadError && (
        <div className="rounded-xl px-3 py-2 mb-4 text-xs flex items-center justify-between" style={{ background: "#FBEAEA", color: "#B3261E" }}>
          <span>{loadError}</span>
          <button onClick={() => setLoadError("")} className="font-medium">✕</button>
        </div>
      )}

      {!loaded ? (
        <p className="text-sm" style={{ color: UI.inkSoft }}>Cargando tu bitácora…</p>
      ) : (
      <div className="flex flex-col lg:flex-row gap-4 lg:items-start">
        {/* ALERTAS */}
        <aside className="lg:w-60 flex-shrink-0 order-1">
          <div className="rounded-2xl p-4" style={{ background: UI.panel, border: `1px solid ${UI.border}` }}>
            <div className="flex items-center gap-2 mb-3">
              <Bell size={16} style={{ color: UI.accent }} />
              <h2 className="font-display text-sm font-semibold">Fechas límite</h2>
            </div>
            {urgentTasks.length === 0 ? (
              <p className="text-xs" style={{ color: UI.inkSoft }}>Sin pendientes urgentes. Vas al día.</p>
            ) : (
              <ul className="space-y-2">
                {urgentTasks.map((t) => {
                  const st = STATUS_STYLE[statusOf(t, now)];
                  return (
                    <li key={t.id} className="rounded-xl px-3 py-2" style={{ background: st.bg }}>
                      <div className="text-xs font-medium leading-snug">{t.title}</div>
                      <div className="text-[11px] font-mono mt-0.5" style={{ color: st.text }}>{relativeLabel(t, now)}</div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>

        {/* HORARIO */}
        <main className="flex-1 order-2 min-w-0">
          <div className="rounded-2xl p-4 sm:p-5" style={{ background: UI.panel, border: `1px solid ${UI.border}` }}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-base sm:text-lg font-semibold">Mi horario</h2>
              <button
                onClick={() => setCourseModal("new")}
                className="flex items-center gap-1 text-xs sm:text-sm font-medium px-3 py-1.5 rounded-lg"
                style={{ background: UI.primary, color: "#fff" }}
              >
                <Plus size={14} /> Agregar curso
              </button>
            </div>

            <div className="overflow-x-auto">
              <div style={{ minWidth: 680 }}>
                <div className="flex">
                  <div style={{ width: 52 }} />
                  {DAYS.map((d, i) => (
                    <div key={d} className="flex-1 text-center pb-2">
                      <span
                        className="font-display text-xs sm:text-sm font-semibold px-2 py-1 rounded-full"
                        style={i === todayIdx ? { background: UI.accentSoft, color: UI.accent } : { color: UI.inkSoft }}
                      >
                        {DAY_LABELS[d]}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex relative" style={{ height: (END_HOUR - START_HOUR) * HOUR_PX }}>
                  <div style={{ width: 52 }} className="relative">
                    {HOURS.map((h) => (
                      <div key={h} className="font-mono text-[10px] absolute" style={{ top: (h - START_HOUR) * HOUR_PX - 6, color: UI.inkSoft }}>
                        {String(h).padStart(2, "0")}:00
                      </div>
                    ))}
                  </div>

                  {DAYS.map((day) => (
                    <div key={day} className="flex-1 relative" style={{ borderLeft: `1px solid ${UI.border}` }}>
                      {HOURS.map((h) => (
                        <div key={h} style={{ position: "absolute", top: (h - START_HOUR) * HOUR_PX, width: "100%", borderTop: `1px solid ${UI.border}` }} />
                      ))}
                      {courses
                        .filter((c) => c.day === day)
                        .map((c) => {
                          const color = courseColors[c.name] || PALETTE[0];
                          const top = (minutesFromStart(c.start) / 60) * HOUR_PX;
                          const height = ((timeToMin(c.end) - timeToMin(c.start)) / 60) * HOUR_PX;
                          return (
                            <button
                              key={c.id}
                              onClick={() => setCourseModal(c)}
                              className="absolute text-left rounded-lg px-1.5 py-1 overflow-hidden"
                              style={{ top, height: Math.max(height, 24), left: 2, right: 2, background: color.bg, border: `1px solid ${color.border}`, color: color.text }}
                            >
                              <div className="text-[10px] sm:text-[11px] font-semibold leading-tight">{c.name}</div>
                              <div className="font-mono text-[9px] sm:text-[10px] opacity-80">{c.start}–{c.end}</div>
                              {c.location && height > 46 && (
                                <div className="text-[9px] opacity-70 flex items-center gap-0.5 mt-0.5">
                                  <MapPin size={9} /> <span>{c.location}</span>
                                </div>
                              )}
                            </button>
                          );
                        })}
                    </div>
                  ))}

                  {showNowLine && (
                    <div className="absolute flex items-center" style={{ top: nowTop, left: 52, right: 0, height: 0 }}>
                      <div style={{ width: 6, height: 6, borderRadius: 999, background: UI.accent, marginLeft: -3 }} />
                      <div style={{ flex: 1, height: 1, background: UI.accent }} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </main>

        {/* TAREAS */}
        <aside className="lg:w-80 flex-shrink-0 order-3">
          <div className="rounded-2xl p-4" style={{ background: UI.panel, border: `1px solid ${UI.border}` }}>
            <h2 className="font-display text-sm font-semibold mb-3">Mis tareas</h2>

            <form onSubmit={addTask} className="space-y-2 mb-4 pb-4" style={{ borderBottom: `1px solid ${UI.border}` }}>
              <input
                type="text"
                placeholder="Nueva tarea"
                value={taskForm.title}
                onChange={(e) => setTaskForm((f) => ({ ...f, title: e.target.value }))}
                className="w-full text-sm px-3 py-2 rounded-lg outline-none"
                style={{ border: `1px solid ${UI.border}` }}
              />
              <div className="flex gap-2">
                <input
                  type="date"
                  value={taskForm.dueDate}
                  onChange={(e) => setTaskForm((f) => ({ ...f, dueDate: e.target.value }))}
                  className="flex-1 text-xs px-2 py-1.5 rounded-lg outline-none"
                  style={{ border: `1px solid ${UI.border}` }}
                  required
                />
                <input
                  type="time"
                  value={taskForm.dueTime}
                  onChange={(e) => setTaskForm((f) => ({ ...f, dueTime: e.target.value }))}
                  className="text-xs px-2 py-1.5 rounded-lg outline-none"
                  style={{ border: `1px solid ${UI.border}`, width: 92 }}
                />
              </div>
              <div className="flex gap-2">
                <select
                  value={taskForm.course}
                  onChange={(e) => setTaskForm((f) => ({ ...f, course: e.target.value }))}
                  className="flex-1 text-xs px-2 py-1.5 rounded-lg outline-none"
                  style={{ border: `1px solid ${UI.border}` }}
                >
                  <option value="">General</option>
                  {uniqueCourseNames.map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
                <select
                  value={taskForm.priority}
                  onChange={(e) => setTaskForm((f) => ({ ...f, priority: e.target.value }))}
                  className="text-xs px-2 py-1.5 rounded-lg outline-none"
                  style={{ border: `1px solid ${UI.border}` }}
                >
                  <option>Alta</option>
                  <option>Media</option>
                  <option>Baja</option>
                </select>
              </div>
              <button type="submit" className="w-full text-xs font-medium py-2 rounded-lg" style={{ background: UI.primary, color: "#fff" }}>
                Agregar tarea
              </button>
            </form>

            {sortedTasks.length === 0 ? (
              <p className="text-xs" style={{ color: UI.inkSoft }}>Aún no tienes tareas registradas.</p>
            ) : (
              <ul className="space-y-1.5 max-h-[420px] overflow-y-auto">
                {sortedTasks.map((t) => {
                  const st = STATUS_STYLE[statusOf(t, now)];
                  const cColor = t.course ? courseColors[t.course] : null;
                  return (
                    <li key={t.id} className="flex items-start gap-2 rounded-xl px-2.5 py-2 group" style={{ background: t.done ? "#FAFAFB" : st.bg }}>
                      <button onClick={() => toggleTask(t.id)} className="mt-0.5 flex-shrink-0">
                        {t.done ? <CheckCircle2 size={16} style={{ color: "#6B8E7C" }} /> : <Circle size={16} style={{ color: UI.inkSoft }} />}
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-medium leading-snug" style={{ color: t.done ? UI.inkSoft : UI.ink, textDecoration: t.done ? "line-through" : "none" }}>
                          {t.title}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                          <span className="font-mono text-[10px]" style={{ color: st.text }}>{relativeLabel(t, now)}</span>
                          {t.course && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded-full" style={{ background: cColor ? cColor.bg : UI.primarySoft, color: cColor ? cColor.text : UI.primary }}>
                              {t.course.length > 18 ? t.course.slice(0, 18) + "…" : t.course}
                            </span>
                          )}
                          <span style={{ width: 6, height: 6, borderRadius: 999, background: priorityDot[t.priority] || priorityDot.Media }} />
                        </div>
                      </div>
                      <button onClick={() => deleteTask(t.id)} className="opacity-0 group-hover:opacity-100 flex-shrink-0" style={{ color: UI.inkSoft }}>
                        <Trash2 size={13} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>
      </div>
      )}

      {courseModal && (
        <CourseModal initial={courseModal === "new" ? null : courseModal} onClose={() => setCourseModal(null)} onSave={saveCourse} onDelete={deleteCourse} />
      )}
    </div>
  );
}

function CourseModal({ initial, onClose, onSave, onDelete }) {
  const [form, setForm] = useState(initial || { name: "", day: "LUN", start: "08:00", end: "10:00", location: "" });

  function submit(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.start || !form.end) return;
    onSave(form);
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center p-4 z-50" style={{ background: "rgba(28,35,51,0.45)" }} onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl p-5" style={{ background: "#fff" }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-base font-semibold">{initial ? "Editar curso" : "Agregar curso"}</h3>
          <button onClick={onClose}><X size={18} style={{ color: "#6B7280" }} /></button>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="text-xs font-medium" style={{ color: "#6B7280" }}>Nombre del curso</label>
            <input type="text" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="w-full text-sm px-3 py-2 rounded-lg mt-1 outline-none" style={{ border: "1px solid #E4E6EE" }} required />
          </div>
          <div>
            <label className="text-xs font-medium" style={{ color: "#6B7280" }}>Día</label>
            <select value={form.day} onChange={(e) => setForm((f) => ({ ...f, day: e.target.value }))} className="w-full text-sm px-3 py-2 rounded-lg mt-1 outline-none" style={{ border: "1px solid #E4E6EE" }}>
              {DAYS.map((d) => (
                <option key={d} value={d}>{DAY_LABELS[d]}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="text-xs font-medium" style={{ color: "#6B7280" }}>Hora inicio</label>
              <input type="time" value={form.start} onChange={(e) => setForm((f) => ({ ...f, start: e.target.value }))} className="w-full text-sm px-3 py-2 rounded-lg mt-1 outline-none" style={{ border: "1px solid #E4E6EE" }} required />
            </div>
            <div className="flex-1">
              <label className="text-xs font-medium" style={{ color: "#6B7280" }}>Hora fin</label>
              <input type="time" value={form.end} onChange={(e) => setForm((f) => ({ ...f, end: e.target.value }))} className="w-full text-sm px-3 py-2 rounded-lg mt-1 outline-none" style={{ border: "1px solid #E4E6EE" }} required />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium" style={{ color: "#6B7280" }}>Ubicación (opcional)</label>
            <input type="text" value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} className="w-full text-sm px-3 py-2 rounded-lg mt-1 outline-none" style={{ border: "1px solid #E4E6EE" }} />
          </div>
          <div className="flex gap-2 pt-2">
            {initial && (
              <button type="button" onClick={() => onDelete(initial.id)} className="text-xs font-medium px-3 py-2 rounded-lg" style={{ background: "#FBEAEA", color: "#B3261E" }}>
                Eliminar
              </button>
            )}
            <button type="submit" className="flex-1 text-sm font-medium py-2 rounded-lg" style={{ background: "#3B4278", color: "#fff" }}>
              Guardar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
import { useState } from "react";
import { ChevronDown, Loader2, Plus } from "lucide-react";
import { PRIORITIES } from "../../lib/constants.js";
import { toISODate } from "../../lib/time.js";

const ESTIMATES = [
  { value: 30, label: "30 min" },
  { value: 60, label: "1 h" },
  { value: 120, label: "2 h" },
  { value: 180, label: "3 h" },
  { value: 300, label: "5 h" },
  { value: 480, label: "8 h" },
];

function emptyForm() {
  return {
    title: "",
    dueDate: toISODate(new Date()),
    dueTime: "23:59",
    course: "",
    priority: "Media",
    estimateMin: 60,
  };
}

/**
 * Alta de tareas. La estimación de duración no es decorativa: es lo que permite
 * al asistente decidir en qué hueco libre cabe cada tarea.
 */
export default function TaskComposer({ courseNames, onAdd }) {
  const [form, setForm] = useState(emptyForm);
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setError("");
  };

  async function submit(e) {
    e.preventDefault();
    if (!form.title.trim()) {
      setError("Escribe de qué trata la tarea.");
      return;
    }
    if (!form.dueDate) {
      setError("Elige una fecha límite.");
      return;
    }
    setBusy(true);
    const ok = await onAdd({
      ...form,
      title: form.title.trim(),
      dueTime: form.dueTime || "23:59",
      estimateMin: Number(form.estimateMin) || 60,
    });
    setBusy(false);
    if (ok) {
      setForm(emptyForm());
      setExpanded(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-2" noValidate>
      <input
        type="text"
        placeholder="¿Qué tienes que hacer?"
        value={form.title}
        onChange={set("title")}
        onFocus={() => setExpanded(true)}
        className="field"
        aria-label="Título de la tarea"
      />

      <div className="flex gap-2">
        <input
          type="date"
          value={form.dueDate}
          onChange={set("dueDate")}
          className="field field-sm flex-1"
          aria-label="Fecha límite"
          required
        />
        <input
          type="time"
          value={form.dueTime}
          onChange={set("dueTime")}
          className="field field-sm"
          style={{ width: 96 }}
          aria-label="Hora límite"
        />
      </div>

      {expanded && (
        <div className="space-y-2 animate-in">
          <div className="flex gap-2">
            <select value={form.course} onChange={set("course")} className="field field-sm flex-1 min-w-0" aria-label="Curso">
              <option value="">General</option>
              {courseNames.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <select value={form.priority} onChange={set("priority")} className="field field-sm" aria-label="Prioridad">
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2">
            <span className="text-[11px] flex-shrink-0" style={{ color: "var(--ink-soft)" }}>
              Me tomará
            </span>
            <select value={form.estimateMin} onChange={set("estimateMin")} className="field field-sm flex-1">
              {ESTIMATES.map((e) => (
                <option key={e.value} value={e.value}>
                  {e.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {error && (
        <p role="alert" className="text-[11px]" style={{ color: "var(--danger)" }}>
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <button type="submit" className="btn btn-primary flex-1" disabled={busy}>
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
          Agregar tarea
        </button>
        {expanded && (
          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="btn btn-ghost !px-2"
            aria-label="Ocultar opciones"
          >
            <ChevronDown size={14} />
          </button>
        )}
      </div>
    </form>
  );
}

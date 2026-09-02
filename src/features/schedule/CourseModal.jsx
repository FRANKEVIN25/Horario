import { useState } from "react";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import Modal from "../../components/Modal.jsx";
import { DAY_LABELS, DEFAULT_VISIBLE_DAYS } from "../../lib/constants.js";
import { findConflicts, validateCourse } from "../../lib/schedule.js";
import { humanDuration, toMinutes } from "../../lib/time.js";

const EMPTY = { name: "", day: "LUN", start: "08:00", end: "10:00", location: "" };
const DAY_OPTIONS = [...DEFAULT_VISIBLE_DAYS, "DOM"];

export default function CourseModal({ initial, courses, onClose, onSave, onDelete }) {
  const [form, setForm] = useState(initial ?? EMPTY);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setError("");
  };

  const start = toMinutes(form.start);
  const end = toMinutes(form.end);
  const duration = start !== null && end !== null && end > start ? end - start : null;
  const conflicts = findConflicts(form, courses);

  async function submit(e) {
    e.preventDefault();
    const check = validateCourse(form);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setBusy(true);
    const ok = await onSave(form);
    setBusy(false);
    if (ok) onClose();
  }

  async function remove() {
    setBusy(true);
    const ok = await onDelete(initial.id);
    setBusy(false);
    if (ok) onClose();
  }

  return (
    <Modal
      title={initial ? "Editar curso" : "Agregar curso"}
      subtitle={duration ? `Duración: ${humanDuration(duration)}` : undefined}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-3.5" noValidate>
        <Field label="Nombre del curso">
          <input
            type="text"
            value={form.name}
            onChange={set("name")}
            placeholder="Análisis y Diseño de Algoritmos"
            className="field"
            required
          />
        </Field>

        <Field label="Día">
          <select value={form.day} onChange={set("day")} className="field">
            {DAY_OPTIONS.map((d) => (
              <option key={d} value={d}>
                {DAY_LABELS[d]}
              </option>
            ))}
          </select>
        </Field>

        <div className="flex gap-3">
          <Field label="Empieza" className="flex-1">
            <input type="time" value={form.start} onChange={set("start")} className="field" required />
          </Field>
          <Field label="Termina" className="flex-1">
            <input type="time" value={form.end} onChange={set("end")} className="field" required />
          </Field>
        </div>

        <Field label="Ubicación" hint="opcional">
          <input
            type="text"
            value={form.location}
            onChange={set("location")}
            placeholder="Campus Central · A3-113"
            className="field"
          />
        </Field>

        {conflicts.length > 0 && (
          <p
            className="text-xs px-3 py-2 rounded-lg flex gap-2"
            style={{ background: "var(--caution-soft)", color: "var(--caution)" }}
          >
            <AlertTriangle size={14} className="flex-shrink-0 mt-px" />
            <span>
              Se cruza con {conflicts.map((c) => `${c.name} (${c.start}–${c.end})`).join(", ")}. Puedes guardarlo
              igual: se mostrará en columnas paralelas.
            </span>
          </p>
        )}

        {error && (
          <p role="alert" className="text-xs px-3 py-2 rounded-lg" style={{ background: "var(--danger-soft)", color: "var(--danger)" }}>
            {error}
          </p>
        )}

        <div className="flex gap-2 pt-1">
          {initial && !confirmDelete && (
            <button type="button" onClick={() => setConfirmDelete(true)} className="btn btn-danger" disabled={busy}>
              <Trash2 size={14} />
              Eliminar
            </button>
          )}
          {initial && confirmDelete && (
            <button type="button" onClick={remove} className="btn btn-danger" disabled={busy}>
              ¿Seguro? Sí, eliminar
            </button>
          )}
          <button type="submit" className="btn btn-primary flex-1 !py-2.5" disabled={busy}>
            {busy && <Loader2 size={15} className="animate-spin" />}
            Guardar
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Field({ label, hint, className = "", children }) {
  return (
    <label className={`block ${className}`}>
      <span className="flex items-baseline gap-1.5 mb-1.5">
        <span className="text-xs font-medium" style={{ color: "var(--ink-soft)" }}>
          {label}
        </span>
        {hint && (
          <span className="text-[11px]" style={{ color: "var(--ink-faint)" }}>
            {hint}
          </span>
        )}
      </span>
      {children}
    </label>
  );
}

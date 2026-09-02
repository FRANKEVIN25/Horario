import { useState } from "react";
import { Loader2, ShieldCheck, Trash2 } from "lucide-react";
import Modal from "../../components/Modal.jsx";
import { resetWorkspace } from "../../api/profile.js";
import { humanError } from "../../lib/supabase.js";
import { toHHMM, toMinutes } from "../../lib/time.js";

const FOCUS_OPTIONS = [
  { value: 30, label: "30 min" },
  { value: 45, label: "45 min" },
  { value: 60, label: "1 hora" },
  { value: 90, label: "1 h 30" },
  { value: 120, label: "2 horas" },
];

const BUFFER_OPTIONS = [
  { value: 0, label: "Sin descanso" },
  { value: 10, label: "10 min" },
  { value: 15, label: "15 min" },
  { value: 30, label: "30 min" },
  { value: 60, label: "1 hora" },
];

/**
 * Ajustes de la cuenta. Las preferencias de aquí no son cosmética: son las
 * reglas con las que el asistente decide qué huecos te propone.
 */
export default function SettingsModal({ profile, email, onSave, onClose, onWorkspaceReset, onError }) {
  const [form, setForm] = useState({
    displayName: profile.displayName,
    dayStart: toHHMM(profile.dayStartMin),
    dayEnd: toHHMM(profile.dayEndMin),
    minFocusMin: profile.minFocusMin,
    bufferMin: profile.bufferMin,
    studyOnSunday: profile.studyOnSunday,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setError("");
  };

  async function submit(e) {
    e.preventDefault();
    const startMin = toMinutes(form.dayStart);
    const endMin = toMinutes(form.dayEnd);

    if (startMin === null || endMin === null) {
      setError("Las horas deben tener el formato HH:MM.");
      return;
    }
    if (endMin <= startMin) {
      setError("La hora de fin de tu día debe ser posterior a la de inicio.");
      return;
    }
    if (endMin - startMin < form.minFocusMin) {
      setError("Tu ventana de estudio es más corta que tu bloque mínimo de concentración.");
      return;
    }

    setBusy(true);
    const ok = await onSave({
      displayName: form.displayName,
      dayStartMin: startMin,
      dayEndMin: endMin,
      minFocusMin: Number(form.minFocusMin),
      bufferMin: Number(form.bufferMin),
      studyOnSunday: form.studyOnSunday,
    });
    setBusy(false);
    if (ok) onClose();
  }

  async function doReset() {
    setResetting(true);
    try {
      await resetWorkspace();
      onWorkspaceReset();
      onClose();
    } catch (err) {
      onError?.(humanError(err, "No pudimos vaciar tu espacio."));
    } finally {
      setResetting(false);
    }
  }

  return (
    <Modal title="Ajustes" subtitle={email} onClose={onClose} maxWidth={480}>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <section className="space-y-3">
          <label className="block">
            <span className="block text-xs font-medium mb-1.5" style={{ color: "var(--ink-soft)" }}>
              ¿Cómo quieres que te llame el asistente?
            </span>
            <input
              type="text"
              value={form.displayName}
              onChange={(e) => set("displayName", e.target.value)}
              placeholder="Frank"
              maxLength={60}
              className="field"
            />
          </label>
        </section>

        <section>
          <h3 className="font-display text-sm font-semibold mb-1">Tu jornada</h3>
          <p className="text-xs mb-3 leading-relaxed" style={{ color: "var(--ink-soft)" }}>
            El asistente solo te propondrá trabajar dentro de esta franja, y nunca en bloques más cortos
            que tu mínimo de concentración.
          </p>

          <div className="space-y-3">
            <div className="flex gap-3">
              <label className="flex-1">
                <span className="block text-xs font-medium mb-1.5" style={{ color: "var(--ink-soft)" }}>
                  Empiezo el día
                </span>
                <input type="time" value={form.dayStart} onChange={(e) => set("dayStart", e.target.value)} className="field" />
              </label>
              <label className="flex-1">
                <span className="block text-xs font-medium mb-1.5" style={{ color: "var(--ink-soft)" }}>
                  Me voy a dormir
                </span>
                <input type="time" value={form.dayEnd} onChange={(e) => set("dayEnd", e.target.value)} className="field" />
              </label>
            </div>

            <div className="flex gap-3">
              <label className="flex-1 min-w-0">
                <span className="block text-xs font-medium mb-1.5" style={{ color: "var(--ink-soft)" }}>
                  Bloque mínimo útil
                </span>
                <select value={form.minFocusMin} onChange={(e) => set("minFocusMin", e.target.value)} className="field">
                  {FOCUS_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex-1 min-w-0">
                <span className="block text-xs font-medium mb-1.5" style={{ color: "var(--ink-soft)" }}>
                  Descanso tras clase
                </span>
                <select value={form.bufferMin} onChange={(e) => set("bufferMin", e.target.value)} className="field">
                  {BUFFER_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={form.studyOnSunday}
                onChange={(e) => set("studyOnSunday", e.target.checked)}
                className="w-4 h-4 accent-[var(--primary)]"
              />
              <span className="text-xs">Puedo estudiar los domingos</span>
            </label>
          </div>
        </section>

        {error && (
          <p role="alert" className="text-xs px-3 py-2 rounded-lg" style={{ background: "var(--danger-soft)", color: "var(--danger)" }}>
            {error}
          </p>
        )}

        <button type="submit" className="btn btn-primary w-full !py-2.5" disabled={busy}>
          {busy && <Loader2 size={15} className="animate-spin" />}
          Guardar ajustes
        </button>
      </form>

      <section className="mt-6 pt-5" style={{ borderTop: "1px solid var(--border)" }}>
        <div className="flex items-start gap-2 mb-3">
          <ShieldCheck size={15} className="flex-shrink-0 mt-0.5" style={{ color: "var(--ok)" }} />
          <p className="text-[11px] leading-relaxed" style={{ color: "var(--ink-soft)" }}>
            Tus cursos y tareas están aislados a nivel de base de datos. Ninguna otra cuenta puede leerlos,
            ni siquiera saltándose la aplicación.
          </p>
        </div>

        {!confirmReset ? (
          <button type="button" onClick={() => setConfirmReset(true)} className="btn btn-ghost text-xs">
            <Trash2 size={13} />
            Vaciar mi espacio
          </button>
        ) : (
          <div className="rounded-xl p-3" style={{ background: "var(--danger-soft)" }}>
            <p className="text-xs mb-2.5 leading-relaxed" style={{ color: "var(--danger)" }}>
              Esto borra <strong>todos</strong> tus cursos y tareas. No se puede deshacer.
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={doReset} className="btn btn-danger text-xs" disabled={resetting}>
                {resetting && <Loader2 size={13} className="animate-spin" />}
                Sí, borrar todo
              </button>
              <button type="button" onClick={() => setConfirmReset(false)} className="btn btn-ghost text-xs">
                Cancelar
              </button>
            </div>
          </div>
        )}
      </section>
    </Modal>
  );
}

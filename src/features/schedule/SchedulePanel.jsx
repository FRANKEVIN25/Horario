import { useState } from "react";
import { CalendarPlus, Columns3, List, Plus, Sparkles } from "lucide-react";
import WeekGrid from "./WeekGrid.jsx";
import DayAgenda from "./DayAgenda.jsx";
import CourseModal from "./CourseModal.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import { SAMPLE_COURSES } from "../../data/sampleSchedule.js";
import { useMediaQuery } from "../../hooks/useMediaQuery.js";

/** Panel del horario: rejilla semanal en pantallas grandes, agenda de un día en
 *  móvil, alta/edición de cursos y onboarding cuando está vacío. */
export default function SchedulePanel({ courses, colors, now, freeSlots, onSaveCourse, onDeleteCourse, onImportSample }) {
  const [modal, setModal] = useState(null); // null | "new" | course
  const [importing, setImporting] = useState(false);
  const isNarrow = useMediaQuery("(max-width: 767px)");
  const [forceView, setForceView] = useState(null); // el usuario puede sobreescribir la vista automática

  const view = forceView ?? (isNarrow ? "day" : "week");

  async function importSample() {
    setImporting(true);
    await onImportSample(SAMPLE_COURSES);
    setImporting(false);
  }

  return (
    <section className="panel p-4 sm:p-5">
      <header className="flex items-center justify-between gap-3 mb-4">
        <div className="min-w-0">
          <h2 className="font-display text-base sm:text-lg font-semibold">Mi horario</h2>
          <p className="text-xs" style={{ color: "var(--ink-soft)" }}>
            {courses.length === 0
              ? "Todavía sin clases"
              : `${courses.length} bloque${courses.length === 1 ? "" : "s"} esta semana`}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {courses.length > 0 && (
            <div className="flex rounded-lg p-0.5" style={{ background: "var(--panel-soft)", border: "1px solid var(--border)" }}>
              <ViewToggle active={view === "week"} onClick={() => setForceView("week")} label="Vista semana" icon={Columns3} />
              <ViewToggle active={view === "day"} onClick={() => setForceView("day")} label="Vista día" icon={List} />
            </div>
          )}
          <button type="button" onClick={() => setModal("new")} className="btn btn-primary">
            <Plus size={14} />
            <span className="hidden sm:inline">Agregar curso</span>
          </button>
        </div>
      </header>

      {courses.length === 0 ? (
        <EmptyState
          icon={CalendarPlus}
          title="Tu horario está en blanco"
          description="Agrega tus clases una por una, o parte de un horario de ejemplo y edítalo a tu gusto."
          action={
            <div className="flex flex-wrap gap-2 justify-center">
              <button type="button" onClick={() => setModal("new")} className="btn btn-primary">
                <Plus size={14} /> Agregar mi primer curso
              </button>
              <button type="button" onClick={importSample} className="btn btn-ghost" disabled={importing}>
                <Sparkles size={14} /> {importing ? "Cargando…" : "Cargar horario de ejemplo"}
              </button>
            </div>
          }
        />
      ) : view === "day" ? (
        <DayAgenda courses={courses} colors={colors} now={now} onSelectCourse={setModal} />
      ) : (
        <WeekGrid courses={courses} colors={colors} now={now} freeSlots={freeSlots} onSelectCourse={setModal} />
      )}

      {modal && (
        <CourseModal
          initial={modal === "new" ? null : modal}
          courses={courses}
          onClose={() => setModal(null)}
          onSave={onSaveCourse}
          onDelete={onDeleteCourse}
        />
      )}
    </section>
  );
}

function ViewToggle({ active, onClick, label, icon: Icon }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className="px-2 py-1 rounded-md transition-colors"
      style={active ? { background: "var(--panel)", color: "var(--primary)", boxShadow: "var(--shadow-sm)" } : { color: "var(--ink-faint)" }}
    >
      <Icon size={14} />
    </button>
  );
}

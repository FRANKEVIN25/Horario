import { useState } from "react";
import { CalendarPlus, Plus, Sparkles } from "lucide-react";
import WeekGrid from "./WeekGrid.jsx";
import CourseModal from "./CourseModal.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import { SAMPLE_COURSES } from "../../data/sampleSchedule.js";

/** Panel del horario: rejilla, alta/edición de cursos y onboarding vacío. */
export default function SchedulePanel({ courses, colors, now, freeSlots, onSaveCourse, onDeleteCourse, onImportSample }) {
  const [modal, setModal] = useState(null); // null | "new" | course
  const [importing, setImporting] = useState(false);

  async function importSample() {
    setImporting(true);
    await onImportSample(SAMPLE_COURSES);
    setImporting(false);
  }

  return (
    <section className="panel p-4 sm:p-5">
      <header className="flex items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="font-display text-base sm:text-lg font-semibold">Mi horario</h2>
          <p className="text-xs" style={{ color: "var(--ink-soft)" }}>
            {courses.length === 0
              ? "Todavía sin clases"
              : `${courses.length} bloque${courses.length === 1 ? "" : "s"} esta semana`}
          </p>
        </div>
        <button type="button" onClick={() => setModal("new")} className="btn btn-primary">
          <Plus size={14} />
          <span className="hidden sm:inline">Agregar curso</span>
          <span className="sm:hidden">Curso</span>
        </button>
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
      ) : (
        <WeekGrid
          courses={courses}
          colors={colors}
          now={now}
          freeSlots={freeSlots}
          onSelectCourse={(c) => setModal(c)}
        />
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

import { useMemo } from "react";
import AppHeader from "./components/AppHeader.jsx";
import Spinner from "./components/Spinner.jsx";
import SchedulePanel from "./features/schedule/SchedulePanel.jsx";
import DeadlinePanel from "./features/tasks/DeadlinePanel.jsx";
import TaskComposer from "./features/tasks/TaskComposer.jsx";
import TaskList from "./features/tasks/TaskList.jsx";
import { buildCourseColors } from "./lib/constants.js";
import { supabase } from "./lib/supabase.js";
import { useNow } from "./hooks/useNow.js";
import { useWorkspace } from "./hooks/useWorkspace.js";

/**
 * Espacio de trabajo de un usuario autenticado.
 *
 * Todo lo que se ve aquí sale de las tablas filtradas por Row Level Security,
 * así que dos cuentas distintas nunca comparten datos aunque usen el mismo
 * navegador.
 */
export default function Workspace({ user, theme, onToggleTheme, onError }) {
  const now = useNow();
  const ws = useWorkspace(user.id, onError);

  const colors = useMemo(() => buildCourseColors(ws.courses), [ws.courses]);
  const courseNames = useMemo(
    () => [...new Set(ws.courses.map((c) => c.name))].sort((a, b) => a.localeCompare(b, "es")),
    [ws.courses],
  );

  return (
    <div className="w-full min-h-full p-3 sm:p-5 lg:p-6 max-w-[1600px] mx-auto">
      <AppHeader
        now={now}
        user={user}
        theme={theme}
        onToggleTheme={onToggleTheme}
        onSignOut={() => supabase.auth.signOut()}
      />

      {ws.loading ? (
        <div className="flex items-center justify-center py-24">
          <Spinner size={20} label="Cargando tu bitácora…" />
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[15rem_minmax(0,1fr)_20rem] xl:grid-cols-[16rem_minmax(0,1fr)_21rem] items-start">
          {/* Alertas — primero en móvil porque es lo más urgente */}
          <div className="lg:order-1 order-1">
            <DeadlinePanel tasks={ws.tasks} now={now} onToggle={ws.toggleTask} />
          </div>

          <div className="lg:order-2 order-3 min-w-0">
            <SchedulePanel
              courses={ws.courses}
              colors={colors}
              now={now}
              freeSlots={[]}
              onSaveCourse={ws.saveCourse}
              onDeleteCourse={ws.removeCourse}
              onImportSample={ws.importCourses}
            />
          </div>

          <div className="lg:order-3 order-2">
            <section className="panel p-4">
              <h2 className="font-display text-sm font-semibold mb-3">Mis tareas</h2>
              <div className="pb-4 mb-4" style={{ borderBottom: "1px solid var(--border)" }}>
                <TaskComposer courseNames={courseNames} onAdd={ws.addTask} />
              </div>
              <TaskList
                tasks={ws.tasks}
                colors={colors}
                now={now}
                onToggle={ws.toggleTask}
                onDelete={ws.removeTask}
              />
            </section>
          </div>
        </div>
      )}
    </div>
  );
}

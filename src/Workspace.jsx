import { useMemo, useState } from "react";
import AppHeader from "./components/AppHeader.jsx";
import Spinner from "./components/Spinner.jsx";
import AssistantPanel from "./features/assistant/AssistantPanel.jsx";
import FreeTimeSummary from "./features/planner/FreeTimeSummary.jsx";
import PlanPanel from "./features/planner/PlanPanel.jsx";
import NowNextCard from "./features/schedule/NowNextCard.jsx";
import SchedulePanel from "./features/schedule/SchedulePanel.jsx";
import SettingsModal from "./features/settings/SettingsModal.jsx";
import DeadlinePanel from "./features/tasks/DeadlinePanel.jsx";
import TaskComposer from "./features/tasks/TaskComposer.jsx";
import TaskList from "./features/tasks/TaskList.jsx";
import { buildCourseColors } from "./lib/constants.js";
import { supabase } from "./lib/supabase.js";
import { useNow } from "./hooks/useNow.js";
import { usePlanner } from "./hooks/usePlanner.js";
import { useProfile } from "./hooks/useProfile.js";
import { useWorkspace } from "./hooks/useWorkspace.js";

/**
 * Espacio de trabajo de un usuario autenticado.
 *
 * Todo lo que se ve aquí sale de tablas filtradas por Row Level Security, así
 * que dos cuentas distintas nunca comparten datos aunque usen el mismo
 * navegador. App monta este componente con key={user.id}, de modo que al
 * cambiar de sesión el estado se descarta entero en vez de arrastrarse.
 */
export default function Workspace({ user, theme, onToggleTheme, onError }) {
  const now = useNow();
  const ws = useWorkspace(user.id, onError);
  const { profile, save: saveProfile } = useProfile(user, onError);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const { slots, byDay, plan, freeNow } = usePlanner(ws.courses, ws.tasks, profile, now);

  const colors = useMemo(() => buildCourseColors(ws.courses), [ws.courses]);
  const courseNames = useMemo(
    () => [...new Set(ws.courses.map((c) => c.name))].sort((a, b) => a.localeCompare(b, "es")),
    [ws.courses],
  );

  return (
    <div className="w-full min-h-full">
      <div
        className="sticky top-0 z-30 px-3 sm:px-5 lg:px-6 pt-3 sm:pt-4 pb-2"
        style={{
          background: "color-mix(in srgb, var(--bg) 82%, transparent)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
        }}
      >
        <div className="max-w-[1600px] mx-auto">
          <AppHeader
            now={now}
            user={user}
            displayName={profile.displayName}
            theme={theme}
            onToggleTheme={onToggleTheme}
            onSignOut={() => supabase.auth.signOut()}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        </div>
      </div>

      <div className="px-3 sm:px-5 lg:px-6 pb-6 max-w-[1600px] mx-auto">
        {ws.loading ? (
          <div className="flex items-center justify-center py-28">
            <Spinner size={20} label="Cargando tu bitácora…" />
          </div>
        ) : (
          <>
            <div className="mb-4">
              <NowNextCard courses={ws.courses} colors={colors} now={now} freeNow={freeNow} />
            </div>

            <div className="grid gap-4 lg:grid-cols-[15rem_minmax(0,1fr)_20rem] xl:grid-cols-[16rem_minmax(0,1fr)_21rem] items-start">
              {/* Alertas — primero en móvil porque es lo más urgente */}
              <div className="order-1 lg:order-1 space-y-4">
                <DeadlinePanel tasks={ws.tasks} now={now} onToggle={ws.toggleTask} />
                {ws.courses.length > 0 && <FreeTimeSummary byDay={byDay} />}
              </div>

              <div className="order-3 lg:order-2 min-w-0 space-y-4">
                <SchedulePanel
                  courses={ws.courses}
                  colors={colors}
                  now={now}
                  freeSlots={slots}
                  onSaveCourse={ws.saveCourse}
                  onDeleteCourse={ws.removeCourse}
                  onImportSample={ws.importCourses}
                />
                {ws.courses.length > 0 && <PlanPanel plan={plan} colors={colors} />}
              </div>

              <div className="order-2 lg:order-3 space-y-4">
                <AssistantPanel
                  profile={profile}
                  courses={ws.courses}
                  tasks={ws.tasks}
                  slots={slots}
                  plan={plan}
                  onError={onError}
                />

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
          </>
        )}
      </div>

      {settingsOpen && (
        <SettingsModal
          profile={profile}
          email={user.email}
          onSave={saveProfile}
          onClose={() => setSettingsOpen(false)}
          onWorkspaceReset={ws.reload}
          onError={onError}
        />
      )}
    </div>
  );
}

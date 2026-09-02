import { useMemo } from "react";
import { Bell, PartyPopper } from "lucide-react";
import EmptyState from "../../components/EmptyState.jsx";
import { STATUS_TONE } from "./TaskList.jsx";
import { relativeLabel, statusOf, taskCounters, upcomingTasks } from "../../lib/tasks.js";

/** Panel de alertas: lo que vence pronto, con el conteo de la semana arriba. */
export default function DeadlinePanel({ tasks, now, onToggle }) {
  const urgent = useMemo(() => upcomingTasks(tasks, now), [tasks, now]);
  const counters = useMemo(() => taskCounters(tasks, now), [tasks, now]);

  return (
    <section className="panel p-4">
      <header className="flex items-center gap-2 mb-3">
        <Bell size={15} style={{ color: "var(--accent)" }} />
        <h2 className="font-display text-sm font-semibold">Fechas límite</h2>
      </header>

      <div className="grid grid-cols-3 gap-1.5 mb-3">
        <Stat value={counters.pendientes} label="pendientes" />
        <Stat value={counters.urgentes} label="hoy" tone="var(--warn)" />
        <Stat value={counters.vencidas} label="vencidas" tone="var(--danger)" />
      </div>

      {urgent.length === 0 ? (
        <EmptyState
          icon={PartyPopper}
          title="Vas al día"
          description="No tienes nada que venza en los próximos tres días."
        />
      ) : (
        <ul className="space-y-1.5">
          {urgent.map((task) => {
            const tone = STATUS_TONE[statusOf(task, now)];
            return (
              <li key={task.id}>
                <button
                  type="button"
                  onClick={() => onToggle(task.id)}
                  className="w-full text-left rounded-xl px-3 py-2 transition-opacity hover:opacity-80"
                  style={{ background: tone.bg }}
                  title="Marcar como hecha"
                >
                  <span className="block text-xs font-medium leading-snug break-words">{task.title}</span>
                  <span className="block font-mono text-[10px] mt-0.5" style={{ color: tone.fg }}>
                    {relativeLabel(task, now)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Stat({ value, label, tone }) {
  return (
    <div className="rounded-xl px-2 py-1.5 text-center" style={{ background: "var(--panel-soft)" }}>
      <div className="font-mono text-base font-semibold leading-none" style={{ color: value > 0 ? tone ?? "var(--ink)" : "var(--ink-faint)" }}>
        {value}
      </div>
      <div className="text-[10px] mt-1" style={{ color: "var(--ink-faint)" }}>
        {label}
      </div>
    </div>
  );
}

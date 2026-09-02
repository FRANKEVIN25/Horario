import { useMemo, useState } from "react";
import { CheckCircle2, Circle, ListTodo, Trash2 } from "lucide-react";
import EmptyState from "../../components/EmptyState.jsx";
import { relativeLabel, sortTasks, statusOf } from "../../lib/tasks.js";
import { humanDuration } from "../../lib/time.js";

export const STATUS_TONE = {
  vencida: { bg: "var(--danger-soft)", fg: "var(--danger)" },
  urgente: { bg: "var(--warn-soft)", fg: "var(--warn)" },
  proxima: { bg: "var(--caution-soft)", fg: "var(--caution)" },
  normal: { bg: "var(--neutral-soft)", fg: "var(--neutral-ink)" },
  hecha: { bg: "var(--panel-soft)", fg: "var(--ink-faint)" },
};

const PRIORITY_DOT = { Alta: "var(--danger)", Media: "var(--warn)", Baja: "var(--ink-faint)" };

const FILTERS = [
  { id: "pendientes", label: "Pendientes", test: (t) => !t.done },
  { id: "hechas", label: "Hechas", test: (t) => t.done },
  { id: "todas", label: "Todas", test: () => true },
];

export default function TaskList({ tasks, colors, now, onToggle, onDelete }) {
  const [filter, setFilter] = useState("pendientes");

  const visible = useMemo(() => {
    const test = FILTERS.find((f) => f.id === filter).test;
    return sortTasks(tasks.filter(test));
  }, [tasks, filter]);

  const counts = useMemo(
    () => ({
      pendientes: tasks.filter((t) => !t.done).length,
      hechas: tasks.filter((t) => t.done).length,
      todas: tasks.length,
    }),
    [tasks],
  );

  return (
    <div>
      <div className="flex gap-1 mb-3" role="tablist" aria-label="Filtrar tareas">
        {FILTERS.map((f) => {
          const active = f.id === filter;
          return (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(f.id)}
              className="text-[11px] font-medium px-2.5 py-1 rounded-full transition-colors"
              style={
                active
                  ? { background: "var(--primary-soft)", color: "var(--primary-soft-ink)" }
                  : { color: "var(--ink-faint)" }
              }
            >
              {f.label} {counts[f.id] > 0 && <span className="font-mono opacity-70">{counts[f.id]}</span>}
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={ListTodo}
          title={filter === "hechas" ? "Nada completado todavía" : "Sin tareas pendientes"}
          description={
            filter === "hechas"
              ? "Cuando marques una tarea como hecha aparecerá aquí."
              : "Agrega tu primera tarea arriba y el asistente te dirá cuándo trabajarla."
          }
        />
      ) : (
        <ul className="space-y-1.5 scroll-area" style={{ maxHeight: "min(46vh, 460px)" }}>
          {visible.map((task) => {
            const status = statusOf(task, now);
            const tone = STATUS_TONE[status];
            const courseColor = task.course ? colors[task.course] : null;

            return (
              <li
                key={task.id}
                className="group flex items-start gap-2 rounded-xl px-2.5 py-2 transition-colors"
                style={{ background: tone.bg }}
              >
                <button
                  type="button"
                  onClick={() => onToggle(task.id)}
                  className="mt-0.5 flex-shrink-0"
                  aria-label={task.done ? `Marcar "${task.title}" como pendiente` : `Marcar "${task.title}" como hecha`}
                >
                  {task.done ? (
                    <CheckCircle2 size={16} style={{ color: "var(--ok)" }} />
                  ) : (
                    <Circle size={16} style={{ color: "var(--ink-faint)" }} />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <p
                    className="text-xs font-medium leading-snug break-words"
                    style={{
                      color: task.done ? "var(--ink-faint)" : "var(--ink)",
                      textDecoration: task.done ? "line-through" : "none",
                    }}
                  >
                    {task.title}
                  </p>
                  <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                    <span className="font-mono text-[10px]" style={{ color: tone.fg }}>
                      {relativeLabel(task, now)}
                    </span>
                    {task.estimateMin > 0 && !task.done && (
                      <span className="text-[10px]" style={{ color: "var(--ink-faint)" }}>
                        · {humanDuration(task.estimateMin)}
                      </span>
                    )}
                    {task.course && (
                      <span
                        className="text-[9px] px-1.5 py-0.5 rounded-full max-w-[13ch] truncate"
                        style={{
                          background: courseColor?.bg ?? "var(--primary-soft)",
                          color: courseColor?.text ?? "var(--primary-soft-ink)",
                        }}
                        title={task.course}
                      >
                        {task.course}
                      </span>
                    )}
                    {!task.done && (
                      <span
                        aria-label={`Prioridad ${task.priority}`}
                        title={`Prioridad ${task.priority}`}
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: 999,
                          background: PRIORITY_DOT[task.priority] ?? PRIORITY_DOT.Media,
                        }}
                      />
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onDelete(task.id)}
                  className="flex-shrink-0 opacity-60 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
                  style={{ color: "var(--ink-faint)" }}
                  aria-label={`Eliminar "${task.title}"`}
                >
                  <Trash2 size={13} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

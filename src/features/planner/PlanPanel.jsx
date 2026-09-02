import { useMemo } from "react";
import { AlertTriangle, CalendarCheck, CheckCircle2, Wand2 } from "lucide-react";
import EmptyState from "../../components/EmptyState.jsx";
import { humanDuration } from "../../lib/time.js";

/**
 * Plan sugerido: en qué hueco trabajar cada tarea pendiente.
 *
 * El reparto lo calcula lib/planner.js, no un modelo de lenguaje. Lo que se ve
 * aquí es aritmética sobre tu horario real, así que las horas siempre existen.
 */
export default function PlanPanel({ plan, colors }) {
  const byDate = useMemo(() => {
    const map = new Map();
    for (const session of plan.sessions) {
      if (!map.has(session.date)) map.set(session.date, { date: session.date, dayLabel: session.dayLabel, offset: session.offset, sessions: [] });
      map.get(session.date).sessions.push(session);
    }
    return [...map.values()];
  }, [plan.sessions]);

  const hasContent = plan.sessions.length > 0 || plan.atRisk.length > 0;

  return (
    <section className="panel p-4 sm:p-5">
      <header className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="font-display text-base font-semibold flex items-center gap-2">
            <Wand2 size={15} style={{ color: "var(--primary)" }} />
            Plan sugerido
          </h2>
          <p className="text-xs mt-0.5" style={{ color: "var(--ink-soft)" }}>
            {plan.sessions.length > 0
              ? `${humanDuration(plan.plannedMin)} repartidos en ${plan.sessions.length} sesión${plan.sessions.length === 1 ? "" : "es"}`
              : "Cómo repartir tus pendientes en los huecos que tienes"}
          </p>
        </div>
      </header>

      {!hasContent ? (
        <EmptyState
          icon={CheckCircle2}
          title={plan.pendingCount === 0 ? "Nada que planificar" : "Sin huecos suficientes"}
          description={
            plan.pendingCount === 0
              ? "No tienes tareas pendientes. Cuando agregues una, aquí verás cuándo trabajarla."
              : "Tus tareas no caben en la jornada que configuraste. Prueba a ampliarla en Ajustes."
          }
        />
      ) : (
        <div className="space-y-4">
          {plan.atRisk.length > 0 && (
            <div className="rounded-xl p-3" style={{ background: "var(--danger-soft)" }}>
              <p className="text-xs font-medium flex items-center gap-1.5 mb-2" style={{ color: "var(--danger)" }}>
                <AlertTriangle size={13} />
                {plan.atRisk.length === 1 ? "Una tarea no cabe" : `${plan.atRisk.length} tareas no caben`}
              </p>
              <ul className="space-y-1.5">
                {plan.atRisk.map((r) => (
                  <li key={r.taskId} className="text-[11px] leading-relaxed">
                    <span className="font-medium">{r.title}</span>
                    <span style={{ color: "var(--danger)" }}> — {r.reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {byDate.map((group) => (
            <div key={group.date}>
              <h3 className="text-[11px] font-semibold uppercase tracking-wide mb-2" style={{ color: "var(--ink-faint)" }}>
                {group.offset === 0 ? "Hoy" : group.offset === 1 ? "Mañana" : group.dayLabel}
                <span className="font-normal normal-case tracking-normal"> · {group.date.slice(8)}/{group.date.slice(5, 7)}</span>
              </h3>
              <ul className="space-y-1.5">
                {group.sessions.map((s, i) => {
                  const color = s.course ? colors[s.course] : null;
                  return (
                    <li
                      key={`${s.taskId}-${i}`}
                      className="flex items-center gap-3 rounded-xl px-3 py-2"
                      style={{ background: "var(--panel-soft)", border: "1px solid var(--border)" }}
                    >
                      <span className="font-mono text-[11px] flex-shrink-0" style={{ color: "var(--primary)" }}>
                        {s.start}–{s.end}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-xs font-medium truncate">{s.title}</span>
                        {s.course && (
                          <span
                            className="inline-block text-[9px] px-1.5 py-0.5 rounded-full mt-0.5 max-w-full truncate"
                            style={{ background: color?.bg ?? "var(--primary-soft)", color: color?.text ?? "var(--primary-soft-ink)" }}
                          >
                            {s.course}
                          </span>
                        )}
                      </span>
                      <span className="text-[10px] flex-shrink-0" style={{ color: "var(--ink-faint)" }}>
                        {humanDuration(s.minutes)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          <p className="text-[10px] flex items-start gap-1.5 pt-1" style={{ color: "var(--ink-faint)" }}>
            <CalendarCheck size={11} className="flex-shrink-0 mt-px" />
            Calculado sobre tus clases y la jornada que configuraste en Ajustes. Cambia tus preferencias y el plan
            se recalcula solo.
          </p>
        </div>
      )}
    </section>
  );
}

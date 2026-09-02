import { useEffect, useMemo, useState } from "react";
import { MapPin, Sunrise } from "lucide-react";
import EmptyState from "../../components/EmptyState.jsx";
import { DAY_LABELS, DAY_SHORT, dayKeyFromDate } from "../../lib/constants.js";
import { sortCourses, visibleDays } from "../../lib/schedule.js";
import { humanDuration, minutesNow, toMinutes } from "../../lib/time.js";

/**
 * Vista de un día para pantallas pequeñas.
 *
 * En móvil la rejilla semanal obligaba a hacer scroll horizontal sobre seis
 * columnas de menos de 60 px, donde no cabía ni el nombre del curso. Aquí se ve
 * un día a la vez, a ancho completo y con los huecos libres entre clases.
 */
export default function DayAgenda({ courses, colors, now, onSelectCourse }) {
  const days = useMemo(() => visibleDays(courses), [courses]);
  const todayKey = dayKeyFromDate(now);
  const [selected, setSelected] = useState(() => (days.includes(todayKey) ? todayKey : days[0]));

  // Si cambia el día real (la app queda abierta de noche), sigue al día actual.
  useEffect(() => {
    if (days.includes(todayKey)) setSelected(todayKey);
  }, [todayKey, days]);

  const dayCourses = useMemo(
    () => sortCourses(courses.filter((c) => c.day === selected)),
    [courses, selected],
  );

  const isToday = selected === todayKey;
  const nowMin = minutesNow(now);

  // Huecos entre una clase y la siguiente, para que se vea el tiempo disponible.
  const rows = useMemo(() => {
    const out = [];
    dayCourses.forEach((course, i) => {
      out.push({ kind: "course", course });
      const next = dayCourses[i + 1];
      if (!next) return;
      const gap = toMinutes(next.start) - toMinutes(course.end);
      if (gap >= 30) out.push({ kind: "gap", minutes: gap, from: course.end, to: next.start });
    });
    return out;
  }, [dayCourses]);

  return (
    <div>
      <div className="flex gap-1 mb-4 overflow-x-auto scroll-area pb-1" role="tablist" aria-label="Día">
        {days.map((day) => {
          const active = day === selected;
          const today = day === todayKey;
          return (
            <button
              key={day}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelected(day)}
              className="flex-1 min-w-[3rem] text-xs font-medium py-2 rounded-xl transition-colors"
              style={
                active
                  ? { background: "var(--primary)", color: "var(--primary-ink)" }
                  : { background: "var(--panel-soft)", color: today ? "var(--accent)" : "var(--ink-soft)" }
              }
            >
              {DAY_SHORT[day]}
            </button>
          );
        })}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={Sunrise}
          title={`${DAY_LABELS[selected]} libre`}
          description="No tienes clases este día. Todo el bloque es tuyo."
        />
      ) : (
        <ul className="space-y-2">
          {rows.map((row, i) =>
            row.kind === "gap" ? (
              <li
                key={`gap-${i}`}
                className="flex items-center gap-2 pl-[4.25rem] text-[11px]"
                style={{ color: "var(--ok)" }}
              >
                <span
                  className="flex-1 rounded-full"
                  style={{
                    height: 1,
                    background: "repeating-linear-gradient(90deg, currentColor 0 4px, transparent 4px 8px)",
                    opacity: 0.5,
                  }}
                />
                <span className="flex-shrink-0">{humanDuration(row.minutes)} libres</span>
                <span
                  className="flex-1 rounded-full"
                  style={{
                    height: 1,
                    background: "repeating-linear-gradient(90deg, currentColor 0 4px, transparent 4px 8px)",
                    opacity: 0.5,
                  }}
                />
              </li>
            ) : (
              <li key={row.course.id}>
                <CourseRow
                  course={row.course}
                  color={colors[row.course.name]}
                  live={isToday && toMinutes(row.course.start) <= nowMin && toMinutes(row.course.end) > nowMin}
                  past={isToday && toMinutes(row.course.end) <= nowMin}
                  onClick={() => onSelectCourse(row.course)}
                />
              </li>
            ),
          )}
        </ul>
      )}
    </div>
  );
}

function CourseRow({ course, color, live, past, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex gap-3 text-left rounded-xl p-2.5 transition-opacity"
      style={{
        background: color?.bg,
        border: `1px solid ${live ? "var(--accent)" : color?.border}`,
        color: color?.text,
        opacity: past ? 0.55 : 1,
      }}
    >
      <div className="font-mono text-[11px] leading-tight flex-shrink-0 pt-0.5" style={{ width: "3.25rem" }}>
        <div className="font-semibold">{course.start}</div>
        <div className="opacity-70">{course.end}</div>
      </div>

      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold leading-snug break-words">{course.name}</div>
        {course.location && (
          <div className="text-[11px] opacity-75 flex items-center gap-1 mt-0.5">
            <MapPin size={11} className="flex-shrink-0" />
            <span className="truncate">{course.location}</span>
          </div>
        )}
      </div>

      {live && (
        <span
          className="flex-shrink-0 self-start text-[9px] font-semibold px-1.5 py-0.5 rounded-full uppercase tracking-wide"
          style={{ background: "var(--accent)", color: "#fff" }}
        >
          Ahora
        </span>
      )}
    </button>
  );
}

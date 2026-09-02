import { useEffect, useMemo, useRef } from "react";
import { MapPin } from "lucide-react";
import { DAY_LABELS, DAY_SHORT, HOUR_PX, dayKeyFromDate } from "../../lib/constants.js";
import { gridRange, layoutDay, visibleDays } from "../../lib/schedule.js";
import { minutesNow } from "../../lib/time.js";

const GUTTER = 54;

/**
 * Rejilla semanal.
 *
 * Corrige tres problemas de la versión anterior:
 *  - los cursos que se solapaban se tapaban entre sí (ahora van en columnas);
 *  - el rango horario estaba fijo en 07:00–21:00 y recortaba lo que caía fuera;
 *  - la línea de "ahora" cruzaba los seis días en vez de solo el día de hoy.
 */
export default function WeekGrid({ courses, colors, now, onSelectCourse, freeSlots = [] }) {
  const scrollRef = useRef(null);
  const days = useMemo(() => visibleDays(courses), [courses]);
  const { startHour, endHour } = useMemo(() => gridRange(courses), [courses]);

  const hours = useMemo(
    () => Array.from({ length: endHour - startHour + 1 }, (_, i) => startHour + i),
    [startHour, endHour],
  );

  const byDay = useMemo(() => {
    const map = {};
    for (const day of days) map[day] = layoutDay(courses.filter((c) => c.day === day));
    return map;
  }, [courses, days]);

  const freeByDay = useMemo(() => {
    const map = {};
    for (const slot of freeSlots) (map[slot.day] ||= []).push(slot);
    return map;
  }, [freeSlots]);

  const todayKey = dayKeyFromDate(now);
  const todayIdx = days.indexOf(todayKey);
  const gridHeight = (endHour - startHour) * HOUR_PX;
  const nowMin = minutesNow(now);
  const nowTop = ((nowMin - startHour * 60) / 60) * HOUR_PX;
  const showNowLine = todayIdx >= 0 && nowMin >= startHour * 60 && nowMin <= endHour * 60;

  // Al abrir, centra la vista en la hora actual en vez de empezar a las 07:00.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !showNowLine) return;
    el.scrollTop = Math.max(0, nowTop - el.clientHeight / 3);
    // solo al montar: después el scroll lo maneja el usuario
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="overflow-x-auto scroll-area">
      <div style={{ minWidth: Math.max(560, days.length * 108 + GUTTER) }}>
        {/* Cabecera de días, pegada arriba al hacer scroll vertical */}
        <div
          className="flex sticky top-0 z-20 pb-2"
          style={{ background: "var(--panel)" }}
        >
          <div style={{ width: GUTTER }} />
          {days.map((day, i) => (
            <div key={day} className="flex-1 text-center px-1">
              <span
                className="font-display text-xs sm:text-sm font-semibold px-2.5 py-1 rounded-full inline-block"
                style={
                  i === todayIdx
                    ? { background: "var(--accent-soft)", color: "var(--accent)" }
                    : { color: "var(--ink-soft)" }
                }
              >
                <span className="hidden sm:inline">{DAY_LABELS[day]}</span>
                <span className="sm:hidden">{DAY_SHORT[day]}</span>
              </span>
            </div>
          ))}
        </div>

        <div
          ref={scrollRef}
          className="scroll-area relative"
          style={{ maxHeight: "min(62vh, 620px)" }}
        >
          <div className="flex relative" style={{ height: gridHeight }}>
            {/* Columna de horas */}
            <div style={{ width: GUTTER }} className="relative flex-shrink-0">
              {hours.map((h) => (
                <div
                  key={h}
                  className="font-mono text-[10px] absolute right-2"
                  style={{ top: (h - startHour) * HOUR_PX - 5, color: "var(--ink-faint)" }}
                >
                  {String(h).padStart(2, "0")}:00
                </div>
              ))}
            </div>

            {days.map((day, dayIdx) => (
              <div
                key={day}
                className="flex-1 relative min-w-0"
                style={{
                  borderLeft: "1px solid var(--border)",
                  background: dayIdx === todayIdx ? "color-mix(in srgb, var(--accent) 4%, transparent)" : "transparent",
                }}
              >
                {/* Líneas de hora */}
                {hours.map((h) => (
                  <div
                    key={h}
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      top: (h - startHour) * HOUR_PX,
                      insetInline: 0,
                      borderTop: "1px solid var(--border)",
                    }}
                  />
                ))}

                {/* Huecos libres sugeridos (bloque 4) */}
                {(freeByDay[day] || []).map((slot) => (
                  <div
                    key={`${slot.day}-${slot.startMin}`}
                    aria-hidden="true"
                    title={slot.label}
                    style={{
                      position: "absolute",
                      top: ((slot.startMin - startHour * 60) / 60) * HOUR_PX,
                      height: ((slot.endMin - slot.startMin) / 60) * HOUR_PX,
                      insetInline: 2,
                      borderRadius: 8,
                      background: "repeating-linear-gradient(45deg, color-mix(in srgb, var(--ok) 12%, transparent) 0 6px, transparent 6px 12px)",
                      border: "1px dashed color-mix(in srgb, var(--ok) 40%, transparent)",
                      pointerEvents: "none",
                    }}
                  />
                ))}

                {/* Cursos */}
                {(byDay[day] || []).map((c) => {
                  const color = colors[c.name] || {};
                  const top = ((c.startMin - startHour * 60) / 60) * HOUR_PX;
                  const height = Math.max(((c.endMin - c.startMin) / 60) * HOUR_PX, 22);
                  const laneWidth = 100 / c.lanes;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSelectCourse(c)}
                      title={`${c.name} · ${c.start}–${c.end}${c.location ? ` · ${c.location}` : ""}`}
                      className="absolute text-left rounded-lg px-1.5 py-1 overflow-hidden transition-transform hover:z-10 hover:scale-[1.02]"
                      style={{
                        top,
                        height,
                        left: `calc(${c.lane * laneWidth}% + 2px)`,
                        width: `calc(${laneWidth}% - 4px)`,
                        background: color.bg,
                        border: `1px solid ${color.border}`,
                        color: color.text,
                        boxShadow: "var(--shadow-sm)",
                      }}
                    >
                      <div className="text-[10px] sm:text-[11px] font-semibold leading-tight line-clamp-2">
                        {c.name}
                      </div>
                      {height > 34 && (
                        <div className="font-mono text-[9px] sm:text-[10px] opacity-80">
                          {c.start}–{c.end}
                        </div>
                      )}
                      {c.location && height > 54 && c.lanes === 1 && (
                        <div className="text-[9px] opacity-75 flex items-center gap-0.5 mt-0.5 truncate">
                          <MapPin size={9} className="flex-shrink-0" />
                          <span className="truncate">{c.location}</span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}

            {/* Línea de "ahora", solo sobre la columna de hoy */}
            {showNowLine && (
              <div
                aria-hidden="true"
                className="absolute pointer-events-none z-10"
                style={{
                  top: nowTop,
                  left: `calc(${GUTTER}px + (100% - ${GUTTER}px) * ${todayIdx} / ${days.length})`,
                  width: `calc((100% - ${GUTTER}px) / ${days.length})`,
                  height: 0,
                }}
              >
                <div className="flex items-center" style={{ marginTop: -3 }}>
                  <div style={{ width: 7, height: 7, borderRadius: 999, background: "var(--accent)" }} />
                  <div style={{ flex: 1, height: 2, background: "var(--accent)", borderRadius: 2 }} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

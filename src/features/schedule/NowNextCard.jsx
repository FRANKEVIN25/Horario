import { useMemo } from "react";
import { ArrowRight, Coffee, MapPin, Radio } from "lucide-react";
import { DAY_LABELS } from "../../lib/constants.js";
import { currentAndNext } from "../../lib/schedule.js";
import { humanDuration } from "../../lib/time.js";

/**
 * La franja de arriba: qué tienes ahora y qué viene después.
 *
 * Es el foco visual de la pantalla porque responde a la única pregunta que uno
 * se hace al abrir la app. Antes había que leer la rejilla entera para saberlo.
 */
export default function NowNextCard({ courses, colors, now, freeNow }) {
  const { current, next, minutesToNext, minutesLeft } = useMemo(
    () => currentAndNext(courses, now),
    [courses, now],
  );

  if (courses.length === 0) return null;

  return (
    <section
      className="rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-stretch gap-4 sm:gap-6"
      style={{
        background: "linear-gradient(135deg, var(--panel) 0%, var(--panel-soft) 100%)",
        border: "1px solid var(--border)",
        boxShadow: "var(--shadow-sm)",
      }}
    >
      <div className="flex-1 min-w-0">
        <Label icon={current ? Radio : Coffee} tone={current ? "var(--accent)" : "var(--ok)"}>
          {current ? "Ahora" : "Libre ahora"}
        </Label>

        {current ? (
          <>
            <h2 className="font-display text-lg sm:text-xl font-semibold leading-tight mt-1.5 break-words">
              {current.name}
            </h2>
            <div className="flex items-center gap-2 flex-wrap mt-1.5">
              <Chip color={colors[current.name]}>
                {current.start}–{current.end}
              </Chip>
              <span className="text-xs" style={{ color: "var(--ink-soft)" }}>
                {minutesLeft > 0 ? `Te quedan ${humanDuration(minutesLeft)}` : "Termina ya"}
              </span>
            </div>
            {current.location && (
              <p className="text-xs flex items-center gap-1 mt-1.5" style={{ color: "var(--ink-faint)" }}>
                <MapPin size={12} className="flex-shrink-0" />
                <span className="truncate">{current.location}</span>
              </p>
            )}
          </>
        ) : (
          <>
            <h2 className="font-display text-lg sm:text-xl font-semibold leading-tight mt-1.5">
              {freeNow ? `${humanDuration(freeNow)} por delante` : "Sin clases ahora"}
            </h2>
            <p className="text-xs mt-1.5" style={{ color: "var(--ink-soft)" }}>
              {freeNow
                ? "Buen momento para adelantar algo de tu lista."
                : "Aprovecha para revisar tus pendientes."}
            </p>
          </>
        )}
      </div>

      {next && (
        <>
          <div className="hidden sm:block" style={{ width: 1, background: "var(--border)" }} />
          <div className="sm:w-56 flex-shrink-0 min-w-0">
            <Label icon={ArrowRight} tone="var(--ink-faint)">
              A continuación
            </Label>
            <p className="text-sm font-medium leading-snug mt-1.5 break-words">{next.name}</p>
            <p className="text-xs mt-1" style={{ color: "var(--ink-soft)" }}>
              {DAY_LABELS[next.day]} · {next.start}
              {minutesToNext !== null && minutesToNext < 24 * 60 && (
                <span style={{ color: "var(--ink-faint)" }}> · en {humanDuration(minutesToNext)}</span>
              )}
            </p>
          </div>
        </>
      )}
    </section>
  );
}

function Label({ icon: Icon, tone, children }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide"
      style={{ color: tone }}
    >
      <Icon size={12} />
      {children}
    </span>
  );
}

function Chip({ color, children }) {
  return (
    <span
      className="font-mono text-[11px] px-2 py-0.5 rounded-full"
      style={{
        background: color?.bg ?? "var(--primary-soft)",
        color: color?.text ?? "var(--primary-soft-ink)",
        border: `1px solid ${color?.border ?? "transparent"}`,
      }}
    >
      {children}
    </span>
  );
}

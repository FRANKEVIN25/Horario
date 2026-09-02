import { Clock3 } from "lucide-react";
import { humanDuration } from "../../lib/time.js";

const DAY_TOTAL_MIN = 14 * 60; // referencia visual: una jornada larga

/** Barras de carga por día: cuánto es clase, cuánto queda libre. */
export default function FreeTimeSummary({ byDay }) {
  const totalFree = byDay.reduce((sum, d) => sum + d.freeMin, 0);
  const best = byDay.reduce((a, b) => (b.freeMin > (a?.freeMin ?? -1) ? b : a), null);

  return (
    <section className="panel p-4">
      <header className="flex items-center gap-2 mb-1">
        <Clock3 size={15} style={{ color: "var(--ok)" }} />
        <h2 className="font-display text-sm font-semibold">Tu tiempo libre</h2>
      </header>
      <p className="text-xs mb-3" style={{ color: "var(--ink-soft)" }}>
        {totalFree === 0
          ? "Sin huecos útiles en los próximos 7 días."
          : `${humanDuration(totalFree)} en 7 días${best && best.freeMin > 0 ? ` · mejor día: ${best.dayLabel}` : ""}`}
      </p>

      <ul className="space-y-2">
        {byDay.map((d) => {
          const classPct = Math.min(100, (d.classMin / DAY_TOTAL_MIN) * 100);
          const freePct = Math.min(100 - classPct, (d.freeMin / DAY_TOTAL_MIN) * 100);
          return (
            <li key={d.date} className="flex items-center gap-2">
              <span
                className="text-[10px] w-8 flex-shrink-0"
                style={{ color: d.offset === 0 ? "var(--accent)" : "var(--ink-faint)" }}
              >
                {d.offset === 0 ? "Hoy" : d.dayLabel.slice(0, 3)}
              </span>

              <span
                className="flex-1 flex rounded-full overflow-hidden"
                style={{ height: 8, background: "var(--panel-soft)" }}
                title={`${d.dayLabel}: ${humanDuration(d.classMin)} de clase, ${humanDuration(d.freeMin)} libres`}
              >
                <span style={{ width: `${classPct}%`, background: "var(--primary)", opacity: 0.75 }} />
                <span style={{ width: `${freePct}%`, background: "var(--ok)", opacity: 0.55 }} />
              </span>

              <span className="font-mono text-[10px] w-11 text-right flex-shrink-0" style={{ color: "var(--ink-faint)" }}>
                {d.freeMin > 0 ? humanDuration(d.freeMin).replace(" min", "m").replace(" h", "h") : "—"}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="flex gap-3 mt-3 text-[10px]" style={{ color: "var(--ink-faint)" }}>
        <span className="flex items-center gap-1">
          <span style={{ width: 8, height: 8, borderRadius: 2, background: "var(--primary)", opacity: 0.75 }} />
          clases
        </span>
        <span className="flex items-center gap-1">
          <span style={{ width: 8, height: 8, borderRadius: 2, background: "var(--ok)", opacity: 0.55 }} />
          libre
        </span>
      </div>
    </section>
  );
}

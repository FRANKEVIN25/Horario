import { useMemo } from "react";
import { buildPlan, findFreeSlots, loadByDay } from "../lib/planner.js";

const HORIZON_DAYS = 7;

/**
 * Análisis de la semana: huecos libres, carga por día y plan sugerido.
 *
 * Se recalcula cuando cambian las clases, las tareas o las preferencias. `now`
 * avanza cada 30 s, así que se redondea al minuto para no rehacer el plan
 * entero por un cambio de segundos.
 */
export function usePlanner(courses, tasks, profile, now) {
  const minuteKey = Math.floor(now.getTime() / 60000);

  return useMemo(() => {
    const anchor = new Date(minuteKey * 60000);
    const slots = findFreeSlots(courses, profile, anchor, HORIZON_DAYS);
    const byDay = loadByDay(courses, slots, anchor, HORIZON_DAYS);
    const plan = buildPlan(tasks, slots, anchor);

    // Minutos libres que quedan ahora mismo, para la tarjeta de "Ahora".
    const todaySlots = slots.filter((s) => s.offset === 0);
    const freeNow = todaySlots.length > 0 ? todaySlots[0].minutes : 0;

    return { slots, byDay, plan, freeNow, horizonDays: HORIZON_DAYS };
    // minuteKey sustituye a `now`: misma información, sin recalcular por segundos
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courses, tasks, profile, minuteKey]);
}

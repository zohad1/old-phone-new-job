import { type Appliance, whichIsOn } from './appliances.ts';
import type { Forecast, Plan } from './bill.ts';
import type { Open } from './runs.ts';

const MINUTE = 60_000;

export type Alert =
  | { kind: 'left-on'; key: string; appliance: Appliance; minutes: number }
  | { kind: 'will-pass'; key: string; at: number; allowed: number }
  | { kind: 'nearly'; key: string; left: number }
  | { kind: 'passed'; key: string };

/** Minutes after which an appliance counts as forgotten, unless the owner has set a time. */
export const patience = (appliance: Appliance) =>
  appliance.alarm ?? Math.max(30, Math.round((3 * appliance.seconds) / 60));

/**
 * What is worth a warning now. Every alert has a key, and the same key is never sent twice. So a
 * forgotten pump rings once, and the bill at most once a week.
 */
export function alerts(
  on: readonly Open[],
  appliances: readonly Appliance[],
  bill: { plan: Plan; forecast: Forecast },
  now: number,
): Alert[] {
  const found: Alert[] = [];
  for (const open of on) {
    const appliance = whichIsOn(open.watts, appliances);
    const minutes = Math.floor((now - open.start) / MINUTE);
    if (appliance && minutes >= patience(appliance)) {
      found.push({ kind: 'left-on', key: `on-${open.start}`, appliance, minutes });
    }
  }

  const { plan, forecast } = bill;
  const left = plan.limit - forecast.used;
  if (plan.limit > 0 && now < plan.start + plan.days * 1440 * MINUTE) {
    if (left <= 0) found.push({ kind: 'passed', key: `passed-${plan.start}` });
    else if (left <= plan.limit * 0.05) {
      found.push({ kind: 'nearly', key: `nearly-${plan.start}`, left });
    } else if (forecast.passedAt !== null && now - plan.start > 3 * 1440 * MINUTE) {
      const week = Math.floor((now - plan.start) / (7 * 1440 * MINUTE));
      found.push({
        kind: 'will-pass',
        key: `will-${plan.start}-${week}`,
        at: forecast.passedAt,
        allowed: forecast.perDayAllowed ?? 0,
      });
    }
  }
  return found;
}

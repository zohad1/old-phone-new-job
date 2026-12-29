import { median, sum } from './math.ts';

const DAY = 86_400_000;

/** What the home owner copies from the last bill. */
export interface Plan {
  /** When the meter was last read, and how many days there are until the next time. */
  start: number;
  days: number;
  /** Units (kWh) that must not be passed, such as 200 in Pakistan. 0 if there is no limit. */
  limit: number;
  /** Price of a unit up to the limit, and above it. */
  price: number;
  priceOver: number;
  /** Whether passing the limit makes every unit dearer, and not only those above it. */
  allUnits: boolean;
}

export interface Forecast {
  used: number;
  perDay: number;
  /** Units on the day when the meter is read again. */
  atEnd: number;
  /** The moment when the limit is passed at this speed, or null if it is not. */
  passedAt: number | null;
  /** What may be used on every remaining day to stay below the limit. */
  perDayAllowed: number | null;
}

/** The last days say more about tomorrow than the whole month. One odd day changes nothing. */
export function usualDay(days: readonly number[]): number {
  const recent = days.slice(-7);
  if (recent.length === 0) return 0;
  return recent.length < 3 ? sum(recent) / recent.length : median(recent);
}

/** `days` are the units of the last full days, the oldest first. */
export function forecast(plan: Plan, used: number, days: readonly number[], now: number): Forecast {
  const end = plan.start + plan.days * DAY;
  const left = Math.max(0, (end - now) / DAY);
  const gone = Math.max(1 / 24, (now - plan.start) / DAY);
  const perDay = usualDay(days) || used / gone;
  const atEnd = used + perDay * left;
  const until = perDay > 0 ? (plan.limit - used) / perDay : Number.POSITIVE_INFINITY;
  return {
    used,
    perDay,
    atEnd,
    passedAt: plan.limit > 0 && atEnd > plan.limit ? now + Math.max(0, until) * DAY : null,
    perDayAllowed: plan.limit > 0 && left > 0 ? Math.max(0, plan.limit - used) / left : null,
  };
}

/** Price of these units, without taxes and fixed charges. */
export function cost(plan: Plan, units: number): number {
  if (plan.limit <= 0 || units <= plan.limit) return units * plan.price;
  if (plan.allUnits) return units * plan.priceOver;
  return plan.limit * plan.price + (units - plan.limit) * plan.priceOver;
}

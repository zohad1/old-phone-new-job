import { type Appliance, group, units, whichOne } from './appliances.ts';
import { type Forecast, forecast, type Plan } from './bill.ts';
import type { Cut } from './cuts.ts';
import { sum } from './math.ts';
import type { Run } from './runs.ts';

const DAY = 86_400_000;
/** The diary counts flashes in pieces of ten minutes. */
export const SLOT = 600_000;
/** A day has to be watched this long before it says something about other days. */
const ENOUGH = 8 * 3600;

export interface Slot {
  /** Start of the ten minutes. */
  at: number;
  flashes: number;
  /** Seconds in which the phone was watching. */
  watched: number;
}

export interface Bill extends Plan {
  /** What the meter showed when the bill was made. */
  atBill: number;
  /** What it showed the last time that somebody looked, and when. */
  reading: { at: number; value: number };
}

export interface Diary {
  slots: readonly Slot[];
  runs: readonly Run[];
  cuts: readonly Cut[];
  appliances: readonly Appliance[];
}

export interface Eater {
  appliance: Appliance;
  runs: Run[];
  units: number;
  seconds: number;
}

export interface Month {
  used: number;
  forecast: Forecast;
  /** Units that the phone has counted since the bill. Appliances are parts of this number. */
  counted: number;
  eaters: Eater[];
  /** Everything that never makes a big step: fridge, fans, lights, chargers. */
  small: number;
  /** Runs without a name, in groups that look alike. */
  unknown: Run[][];
  cuts: Cut[];
}

export interface Day {
  at: number;
  units: number;
  watched: number;
}

export const midnight = (at: number) => new Date(at).setHours(0, 0, 0, 0);

/** Units for every day, the oldest first. */
export function days(slots: readonly Slot[], flashesPerUnit: number): Day[] {
  const all = new Map<number, Day>();
  for (const slot of slots) {
    const at = midnight(slot.at);
    const day = all.get(at) ?? { at, units: 0, watched: 0 };
    day.units += slot.flashes / flashesPerUnit;
    day.watched += slot.watched;
    all.set(at, day);
  }
  return [...all.values()].sort((a, b) => a.at - b.at);
}

/** Units since a moment. A slot that has begun before it counts in part. */
export function unitsSince(slots: readonly Slot[], since: number, flashesPerUnit: number): number {
  return (
    sum(
      slots.map((slot) => {
        const part = Math.min(1, Math.max(0, (slot.at + SLOT - since) / SLOT));
        return slot.flashes * part;
      }),
    ) / flashesPerUnit
  );
}

export function month(diary: Diary, bill: Bill, flashesPerUnit: number, now: number): Month {
  const { slots, appliances } = diary;
  const used = Math.max(
    0,
    bill.reading.value - bill.atBill + unitsSince(slots, bill.reading.at, flashesPerUnit),
  );
  const full = days(slots, flashesPerUnit)
    .filter((day) => day.at + DAY <= now && day.watched >= ENOUGH)
    .map((day) => day.units * (86_400 / day.watched));

  const runs = diary.runs.filter((run) => run.end > bill.start);
  const eaters = new Map<string, Eater>();
  const unknown: Run[] = [];
  for (const run of runs) {
    const appliance = whichOne(run, appliances);
    if (!appliance) {
      unknown.push(run);
      continue;
    }
    const eater = eaters.get(appliance.id) ?? { appliance, runs: [], units: 0, seconds: 0 };
    eater.runs.push(run);
    eater.units += units([run]);
    eater.seconds += (run.end - run.start) / 1000;
    eaters.set(appliance.id, eater);
  }
  const counted = unitsSince(slots, bill.start, flashesPerUnit);
  return {
    used,
    forecast: forecast(bill, used, full, now),
    counted,
    eaters: [...eaters.values()].sort((a, b) => b.units - a.units),
    small: Math.max(0, counted - units(runs)),
    unknown: group(unknown),
    cuts: diary.cuts.filter((cut) => (cut.end ?? now) > bill.start),
  };
}

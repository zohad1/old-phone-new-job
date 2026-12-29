import { median, sum } from './math.ts';
import type { Run } from './runs.ts';

export interface Appliance {
  id: string;
  name: string;
  watts: number;
  /** How long it is usually on, in seconds. */
  seconds: number;
  /** Warn when it is on for this many minutes. */
  alarm?: number;
}

/** What is common in homes. Only used to suggest a name, never to give one. */
const COMMON: readonly { name: string; watts: [number, number]; seconds: number }[] = [
  { name: 'Kettle', watts: [1400, 2400], seconds: 200 },
  { name: 'Iron', watts: [800, 1300], seconds: 150 },
  { name: 'Microwave', watts: [900, 1500], seconds: 150 },
  { name: 'Water pump', watts: [350, 1100], seconds: 900 },
  { name: 'Air conditioner', watts: [900, 2200], seconds: 1800 },
  { name: 'Water heater', watts: [1500, 3500], seconds: 1500 },
  { name: 'Washing machine', watts: [300, 600], seconds: 600 },
  { name: 'Heater', watts: [700, 2200], seconds: 3600 },
];

const seconds = (run: Run) => Math.max(1, (run.end - run.start) / 1000);
const spread = (watts: number) => 0.05 * watts + 15;

/** How badly a run fits an appliance. Below 1 is a very good fit. */
function misfit(run: Run, appliance: Appliance): number {
  const power = (appliance.watts - run.watts) / spread(appliance.watts);
  const time = Math.log(seconds(run) / appliance.seconds) / 0.8;
  return Math.abs(power) > 3 ? Number.POSITIVE_INFINITY : power ** 2 + time ** 2;
}

/** The appliance that made this run, or null if none of them fits. */
export function whichOne(run: Run, appliances: readonly Appliance[]): Appliance | null {
  let best: Appliance | null = null;
  let least = Number.POSITIVE_INFINITY;
  for (const appliance of appliances) {
    const cost = misfit(run, appliance);
    if (cost < least) {
      least = cost;
      best = appliance;
    }
  }
  return best;
}

/** What could be on, judged only from its power, because it has not ended yet. */
export function whichIsOn(watts: number, appliances: readonly Appliance[]): Appliance | null {
  const off = (one: Appliance) => Math.abs(one.watts - watts) / spread(one.watts);
  const [best] = [...appliances].sort((a, b) => off(a) - off(b));
  return best && off(best) <= 3 ? best : null;
}

/** Learns an appliance from runs that somebody has named. */
export function learn(id: string, name: string, runs: readonly Run[]): Appliance {
  return {
    id,
    name,
    watts: Math.round(median(runs.map((run) => run.watts))),
    seconds: Math.round(median(runs.map(seconds))),
  };
}

/** Puts neighbours together, as long as the next number is not more than this much bigger. */
function chain(runs: readonly Run[], size: (run: Run) => number, step: (before: number) => number) {
  const groups: Run[][] = [];
  for (const run of [...runs].sort((a, b) => size(a) - size(b))) {
    const last = groups.at(-1);
    const before = last?.at(-1);
    if (last && before && size(run) - size(before) < step(size(before))) last.push(run);
    else groups.push([run]);
  }
  return groups;
}

/**
 * Runs that look alike belong together, so they need only one name. A kettle and an air conditioner
 * can need the same power, but one is on for minutes and the other for an hour.
 */
export function group(runs: readonly Run[]): Run[][] {
  return chain(
    runs,
    (run) => run.watts,
    (watts) => 0.04 * watts + 8,
  )
    .flatMap((alike) => chain(alike, seconds, (before) => 1.5 * before + 30))
    .sort((a, b) => units(b) - units(a));
}

/** Names worth suggesting for these runs, the likeliest first. */
export function suggest(runs: readonly Run[]): string[] {
  const { watts, seconds: usual } = learn('', '', runs);
  return COMMON.filter((one) => watts >= one.watts[0] * 0.9 && watts <= one.watts[1] * 1.1)
    .sort((a, b) => Math.abs(Math.log(usual / a.seconds)) - Math.abs(Math.log(usual / b.seconds)))
    .map((one) => one.name);
}

/** How long such a thing is usually on, for something that is named while it is still running. */
export const usualSeconds = (name: string) =>
  COMMON.find((one) => one.name.toLowerCase() === name.trim().toLowerCase())?.seconds ?? 900;

/** Units (kWh) that these runs have used. */
export const units = (runs: readonly Run[]) =>
  sum(runs.map((run) => (run.watts * seconds(run)) / 3.6e6));

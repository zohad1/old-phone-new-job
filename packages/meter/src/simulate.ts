import { type Dice, dice } from './math.ts';
import type { Run } from './runs.ts';

/** A home that does not exist, for the tests, the measurements and the demo on the site. */
export interface Habit {
  name: string;
  watts: number;
  /** Shortest and longest time that it is on, in seconds. */
  on: [number, number];
  /** Average time between two uses, in seconds. */
  every: number;
}

export const HABITS: readonly Habit[] = [
  { name: 'Air conditioner', watts: 1350, on: [900, 3000], every: 5000 },
  { name: 'Iron', watts: 1000, on: [60, 240], every: 30_000 },
  { name: 'Water pump', watts: 750, on: [600, 1500], every: 30_000 },
  { name: 'Kettle', watts: 1800, on: [120, 300], every: 20_000 },
  { name: 'Microwave', watts: 1200, on: [60, 300], every: 20_000 },
  { name: 'Fridge', watts: 140, on: [700, 1300], every: 1500 },
];

export interface TrueRun extends Run {
  name: string;
}

export interface Home {
  runs: TrueRun[];
  /** Moments when the light flashes, in milliseconds. */
  flashes: number[];
  units: number;
}

export interface HomeOptions {
  days: number;
  flashesPerUnit: number;
  seed: number;
  start?: number;
  habits?: readonly Habit[];
  /** Makes the appliances of every home a little different. */
  vary?: number;
  /** No flashes in these times. */
  cuts?: readonly { start: number; end: number }[];
}

const DAY = 86_400_000;

function live(habits: readonly Habit[], start: number, days: number, vary: number, d: Dice) {
  const runs: TrueRun[] = [];
  const end = start + days * DAY;
  for (const habit of habits) {
    const own = habit.watts * d.between(1 - vary, 1 + vary);
    let at = start;
    while (at < end) {
      at += (300 + d.wait(habit.every)) * 1000;
      const stop = at + d.between(...habit.on) * 1000;
      if (stop < end)
        runs.push({
          name: habit.name,
          start: at,
          end: stop,
          watts: own * (1 + 0.025 * d.normal()),
        });
      at = stop;
    }
  }
  for (let i = 0; i < days * 25; i++) {
    const at = start + d.between(0, days * DAY - 9_000_000);
    runs.push({
      name: '',
      start: at,
      end: at + d.between(600, 9000) * 1000,
      watts: d.between(10, 80),
    });
  }
  return runs.sort((a, b) => a.start - b.start);
}

/** Lets a home run and gives every flash of its meter. */
export function home(options: HomeOptions): Home {
  const { days, flashesPerUnit, seed, start = 0, habits = HABITS, vary = 0.2, cuts = [] } = options;
  const d = dice(seed);
  const runs = live(habits, start, days, vary, d);
  const changes = runs.flatMap((run) => [
    { at: run.start, watts: run.watts },
    { at: run.end, watts: -run.watts },
  ]);
  for (let at = start; at < start + days * DAY; at += 60_000) changes.push({ at, watts: 0 });
  changes.sort((a, b) => a.at - b.at);

  const perFlash = 3.6e9 / flashesPerUnit;
  const flashes: number[] = [];
  let watts = 70;
  let now = start;
  let charge = 0;
  let used = 0;
  for (const change of changes) {
    const wobble = Math.max(20, watts + 4 * d.normal());
    const dark = cuts.some((cut) => now >= cut.start && now < cut.end);
    const flow = dark ? 0 : wobble;
    let from = now;
    while (flow > 0 && charge + flow * (change.at - from) >= perFlash) {
      from += (perFlash - charge) / flow;
      charge = 0;
      flashes.push(from);
    }
    charge += flow * (change.at - from);
    used += flow * (change.at - now);
    watts += change.watts;
    now = change.at;
  }
  return { runs, flashes, units: used / 3.6e9 };
}

export interface FilmOptions {
  seed: number;
  fps?: number;
  /** How long the light is on, and how long the camera looks for one picture, in milliseconds. */
  flash?: number;
  shutter?: number;
  dark?: number;
  bright?: number;
  noise?: number;
  /** Times when somebody switches on a lamp in the room, and how much it adds. */
  lamps?: readonly { start: number; end: number; adds: number }[];
}

/** What a phone's camera sees of these flashes: one brightness for every picture. */
export function* film(flashes: readonly number[], until: number, options: FilmOptions) {
  const {
    seed,
    fps = 30,
    flash = 50,
    shutter = 20,
    dark = 40,
    bright = 120,
    noise = 2,
    lamps = [],
  } = options;
  const d = dice(seed);
  let first = 0;
  let at = 0;
  while (at < until) {
    while (first < flashes.length && (flashes[first] as number) + flash < at) first += 1;
    let lit = 0;
    for (let i = first; i < flashes.length && (flashes[i] as number) < at + shutter; i++) {
      const on = flashes[i] as number;
      lit += Math.min(at + shutter, on + flash) - Math.max(at, on);
    }
    const room = lamps.reduce(
      (all, lamp) => (at >= lamp.start && at < lamp.end ? all + lamp.adds : all),
      0,
    );
    const light = dark + room + (bright * lit) / shutter + noise * d.normal();
    yield { at: at + shutter / 2, light: Math.min(255, Math.max(0, light)) };
    at += 1000 / fps + 2 * d.normal();
  }
}

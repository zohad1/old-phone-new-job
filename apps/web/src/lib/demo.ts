import {
  type Appliance,
  type Cut,
  HABITS,
  home,
  midnight,
  PowerFinder,
  type Run,
  RunFinder,
  SLOT,
  type Slot,
} from '@old-phone/meter';
import type { Settings } from './diary.ts';

const DAY = 86_400_000;
const DAYS = 17;
const PER_UNIT = 800;

/** What the appliances of this home are called. The iron is left for the visitor. */
const KNOWN: Appliance[] = [
  { id: 'cooler', name: 'Air conditioner', watts: 1350, seconds: 1700 },
  { id: 'pump', name: 'Water pump', watts: 750, seconds: 1000 },
  { id: 'kettle', name: 'Kettle', watts: 1800, seconds: 200 },
  { id: 'microwave', name: 'Microwave', watts: 1200, seconds: 170 },
];

/** Two and a half weeks in a home that does not exist, seen through the real engine. */
export function demoHome(now: number) {
  const start = midnight(now - DAYS * DAY);
  const cuts: Cut[] = [2, 5, 6, 9, 13, 15].flatMap((day, i) => {
    const at = start + day * DAY + (13 + (i % 3) * 3) * 3_600_000;
    return [{ start: at, end: at + (35 + 20 * (i % 4)) * 60_000 }];
  });
  const real = home({
    days: (now - start) / DAY,
    flashesPerUnit: PER_UNIT,
    seed: 21,
    start,
    vary: 0,
    habits: HABITS.map((one) => (one.name === 'Air conditioner' ? { ...one, every: 13_000 } : one)),
    cuts: cuts.map((cut) => ({ start: cut.start, end: cut.end as number })),
  });

  const slots: Slot[] = [];
  for (let at = start; at < now; at += SLOT) slots.push({ at, flashes: 0, watched: 600 });
  const power = new PowerFinder(PER_UNIT);
  const finder = new RunFinder();
  const runs: Run[] = [];
  let next = 0;
  for (const flash of real.flashes) {
    const cut = cuts[next];
    if (cut?.end && flash > cut.end) {
      power.pause();
      finder.clear();
      next += 1;
    }
    const slot = slots[Math.floor((flash - start) / SLOT)];
    if (slot) slot.flashes += 1;
    const step = power.push(flash);
    const run = step && finder.push(step);
    if (run) runs.push(run);
    finder.check(power.watts(flash) ?? Number.POSITIVE_INFINITY);
  }

  const settings: Settings = {
    flashesPerUnit: PER_UNIT,
    currency: 'Rs',
    spot: { x: 0.5, y: 0.5 },
    channel: '',
    bill: {
      start,
      days: 30,
      limit: 200,
      price: 23,
      priceOver: 34,
      allUnits: true,
      atBill: 41_200,
      reading: { at: start, value: 41_200 },
    },
  };
  return { settings, slots, runs, cuts, appliances: KNOWN };
}

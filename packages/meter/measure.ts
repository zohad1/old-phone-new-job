/** Measures the whole engine on homes that do not exist. Run it with: npm run measure */
import {
  type Appliance,
  FlashFinder,
  film,
  group,
  HABITS,
  home,
  learn,
  median,
  PowerFinder,
  type Run,
  RunFinder,
  units,
  whichOne,
} from './src/index.ts';

const DAYS = 10;
const HOMES = 12;
const big = HABITS.filter((habit) => habit.watts >= 300).map((habit) => habit.name);

function flashesThroughCamera() {
  console.log('Counting flashes through a camera with 30 pictures a second, 10 minutes each');
  for (const [name, watts] of [
    ['300 W', 300],
    ['2,000 W', 2000],
    ['6,000 W', 6000],
  ] as const) {
    const gap = 3.6e9 / (3200 * watts);
    const flashes = Array.from({ length: Math.floor(600_000 / gap) }, (_, i) => 1000 + i * gap);
    const line = [20, 40, 80].map((flash) => {
      const finder = new FlashFinder();
      let found = 0;
      for (const { at, light } of film(flashes, 602_000, { seed: 1, flash }))
        if (finder.push(at, light) !== null) found += 1;
      return `${flash} ms: ${(100 * (found / flashes.length - 1)).toFixed(1)}%`;
    });
    console.log(`  ${name} at 3,200 flashes per unit, light on for ${line.join(', ')}`);
  }
}

/** Why the dark level is learnt all the time. A lamp is switched on and off every few minutes. */
function lampsInTheRoom() {
  const flashes = Array.from({ length: 1190 }, (_, i) => 1000 + i * 500);
  const lamps = Array.from({ length: 5 }, (_, i) => ({
    start: (2 * i + 1) * 60_000,
    end: (2 * i + 2) * 60_000,
    adds: 70,
  }));
  const finder = new FlashFinder();
  let fixed = 0;
  let learnt = 0;
  let was = false;
  for (const { at, light } of film(flashes, 600_000, { seed: 2, lamps })) {
    const lit = light > 100;
    if (lit && !was) fixed += 1;
    was = lit;
    if (finder.push(at, light) !== null) learnt += 1;
  }
  const off = (count: number) => `${(100 * (count / flashes.length - 1)).toFixed(1)}%`;
  console.log(
    `\nWith a lamp that goes on and off: fixed level ${off(fixed)}, learnt level ${off(learnt)}`,
  );
}

/** The runs of one home, found from its flashes. The camera's timing is off by up to 1/60 second. */
function watch(flashes: readonly number[], perUnit: number, seed: number) {
  const power = new PowerFinder(perUnit);
  const finder = new RunFinder();
  const runs: Run[] = [];
  let state = seed;
  for (const flash of flashes) {
    state = (state * 16807) % 2147483647;
    if (state % 1000 < 3) continue;
    const at = flash + ((state % 1000) / 1000 - 0.5) * 33;
    const step = power.push(at);
    const run = step && finder.push(step);
    if (run) runs.push(run);
    finder.check(power.watts(at) ?? Number.POSITIVE_INFINITY);
  }
  return runs;
}

function wholeHomes(perUnit: number) {
  let truth = 0;
  let found = 0;
  let right = 0;
  let named = 0;
  let extra = 0;
  const off: number[] = [];
  for (let seed = 1; seed <= HOMES; seed++) {
    const real = home({ days: DAYS, flashesPerUnit: perUnit, seed });
    const runs = watch(real.flashes, perUnit, seed);
    const wanted = real.runs.filter((run) => big.includes(run.name));
    const match = (run: Run) =>
      wanted.find(
        (one) =>
          Math.abs(one.start - run.start) < 30_000 &&
          Math.abs(one.watts - run.watts) < 0.2 * one.watts + 60,
      );
    // Somebody names the first two runs of every appliance. The rest is up to the engine.
    const appliances: Appliance[] = big.flatMap((name) => {
      const first = runs.filter((run) => match(run)?.name === name).slice(0, 2);
      return first.length ? [learn(name, name, first)] : [];
    });
    truth += wanted.length;
    const mine = new Map<string, Run[]>();
    for (const run of runs) {
      const real = match(run);
      const guess = whichOne(run, appliances)?.name;
      if (!real) extra += 1;
      else {
        found += 1;
        if (guess) named += 1;
        if (guess === real.name) right += 1;
      }
      if (guess) mine.set(guess, [...(mine.get(guess) ?? []), run]);
    }
    for (const name of big) {
      const used = units(wanted.filter((run) => run.name === name));
      off.push((100 * Math.abs(units(mine.get(name) ?? []) - used)) / real.units);
    }
    if (seed === 1)
      console.log(`  (home 1 asks for ${group(runs).length} names if nothing is known)`);
  }
  const part = (a: number, b: number) => `${((100 * a) / b).toFixed(1)}%`;
  console.log(
    `  ${perUnit} flashes per unit: ${part(found, truth)} of ${truth} runs found, ${extra} that did not happen, ` +
      `${part(named, found)} got a name, ${part(right, found)} the right one. ` +
      `Share of the bill off by ${median(off).toFixed(1)} points in the middle, ${Math.max(...off).toFixed(1)} at worst`,
  );
}

flashesThroughCamera();
lampsInTheRoom();
console.log(`\n${HOMES} homes, ${DAYS} days each`);
for (const perUnit of [800, 1600, 3200]) wholeHomes(perUnit);

import { describe, expect, it } from 'vitest';
import { FlashFinder, film, home, PowerFinder, type Run, RunFinder } from '../src/index.ts';

describe('from the camera to the appliance', () => {
  it('counts the units of a night, and finds what was on', () => {
    const real = home({ days: 1, flashesPerUnit: 1600, seed: 11 });
    const until = 8 * 3_600_000;
    const flashes = real.flashes.filter((at) => at < until - 1000);
    const flash = new FlashFinder();
    const power = new PowerFinder(1600);
    const finder = new RunFinder();
    const runs: Run[] = [];
    let count = 0;
    for (const { at, light } of film(flashes, until, { seed: 3 })) {
      const moment = flash.push(at, light);
      if (moment === null) continue;
      count += 1;
      const step = power.push(moment);
      const run = step && finder.push(step);
      if (run) runs.push(run);
      finder.check(power.watts(moment) ?? Number.POSITIVE_INFINITY);
    }
    expect(Math.abs(count / flashes.length - 1)).toBeLessThan(0.002);
    const big = real.runs.filter((run) => run.watts > 400 && run.end < until - 120_000);
    const found = big.filter((one) =>
      runs.some(
        (run) =>
          Math.abs(run.start - one.start) < 30_000 && Math.abs(run.watts / one.watts - 1) < 0.15,
      ),
    );
    expect(big.length).toBeGreaterThan(3);
    expect(found.length / big.length).toBeGreaterThan(0.9);
  }, 20_000);
});

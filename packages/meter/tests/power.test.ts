import { describe, expect, it } from 'vitest';
import { PowerFinder, type Step, wattsFor } from '../src/index.ts';

/** Flashes of a meter with 1,600 per unit, for pieces of [watts, seconds]. */
function flashes(pieces: [number, number][]) {
  const all: number[] = [];
  let at = 0;
  for (const [watts, seconds] of pieces) {
    const gap = 3.6e9 / (1600 * watts);
    const end = at + seconds * 1000;
    for (; at < end; at += gap) all.push(at);
  }
  return all;
}

function steps(moments: number[]) {
  const finder = new PowerFinder(1600);
  return {
    finder,
    found: moments.map((at) => finder.push(at)).filter((s): s is Step => s !== null),
  };
}

describe('PowerFinder', () => {
  it('knows the watts from the time between two flashes', () => {
    expect(wattsFor(2250, 1600)).toBe(1000);
  });

  it('finds a kettle going on and off', () => {
    const { found } = steps(
      flashes([
        [100, 600],
        [1900, 180],
        [100, 600],
      ]),
    );
    expect(found).toHaveLength(2);
    expect(found[0]?.watts).toBeCloseTo(1800, -1);
    expect(found[1]?.watts).toBeCloseTo(-1800, -1);
    // The last slow flash is at 607.5 seconds. From there on, they come fast.
    expect(found[0]?.at).toBeCloseTo(607_500, -1);
  });

  it('is right about something that starts just after the phone', () => {
    const all = flashes([
      [300, 9],
      [2100, 60],
      [300, 90],
    ]);
    expect(Math.round((steps(all).found[0]?.watts ?? 0) / 100)).toBe(18);
  });

  it('is not fooled by a flash that was missed', () => {
    const all = flashes([[1000, 600]]);
    expect(steps(all.filter((_, i) => i % 40 !== 20)).found).toHaveLength(0);
  });

  it('tells two appliances apart that start one after the other', () => {
    const { found } = steps(
      flashes([
        [200, 600],
        [1200, 60],
        [2000, 60],
      ]),
    );
    expect(found.map((s) => Math.round(s.watts / 100))).toEqual([10, 8]);
  });

  it('lowers the power when the next flash is late', () => {
    const { finder } = steps(flashes([[1000, 60]]));
    expect(finder.watts(60_000)).toBeCloseTo(1000, 0);
    expect(finder.watts(58_500 + 22_500)).toBeLessThan(110);
  });

  it('forgets the past after a pause', () => {
    const { finder } = steps(flashes([[1000, 60]]));
    finder.pause();
    expect(finder.watts(70_000)).toBeNull();
    expect(finder.push(9_000_000)).toBeNull();
    expect(finder.watts(9_000_000)).toBeNull();
  });
});

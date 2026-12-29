import { describe, expect, it } from 'vitest';
import {
  type Appliance,
  group,
  learn,
  type Run,
  RunFinder,
  suggest,
  units,
  whichIsOn,
  whichOne,
} from '../src/index.ts';

const MINUTE = 60_000;
const run = (watts: number, minutes: number, start = 0): Run => ({
  start,
  end: start + minutes * MINUTE,
  watts,
});

describe('RunFinder', () => {
  it('pairs on and off, also when they overlap', () => {
    const finder = new RunFinder();
    finder.push({ at: 0, watts: 1350 });
    finder.push({ at: 5 * MINUTE, watts: 1800 });
    expect(finder.open).toHaveLength(2);
    expect(finder.push({ at: 8 * MINUTE, watts: -1790 })).toEqual({
      start: 5 * MINUTE,
      end: 8 * MINUTE,
      watts: 1795,
    });
    expect(finder.push({ at: 30 * MINUTE, watts: -1360 })?.start).toBe(0);
    expect(finder.open).toHaveLength(0);
  });

  it('ignores an off that belongs to nothing', () => {
    const finder = new RunFinder();
    finder.push({ at: 0, watts: 700 });
    expect(finder.push({ at: MINUTE, watts: -2000 })).toBeNull();
    expect(finder.open).toHaveLength(1);
  });

  it('drops what cannot be on, because the home uses less', () => {
    const finder = new RunFinder();
    finder.push({ at: 0, watts: 1800 });
    for (let i = 0; i < 8; i++) finder.check(120);
    expect(finder.open).toHaveLength(1);
    finder.check(120);
    expect(finder.open).toHaveLength(0);
  });
});

describe('names', () => {
  const kettle: Appliance = { id: 'k', name: 'Kettle', watts: 1400, seconds: 200 };
  const cooler: Appliance = { id: 'a', name: 'Air conditioner', watts: 1350, seconds: 1800 };

  it('uses the time when the power is the same', () => {
    expect(whichOne(run(1380, 3), [cooler, kettle])?.id).toBe('k');
    expect(whichOne(run(1380, 40), [cooler, kettle])?.id).toBe('a');
  });

  it('gives no name when nothing fits', () => {
    expect(whichOne(run(700, 10), [cooler, kettle])).toBeNull();
    expect(whichIsOn(700, [cooler, kettle])).toBeNull();
    expect(whichIsOn(1345, [cooler, kettle])?.id).toBe('a');
  });

  it('learns from the runs that got a name', () => {
    expect(learn('p', 'Water pump', [run(740, 10), run(760, 14), run(750, 12)])).toEqual({
      id: 'p',
      name: 'Water pump',
      watts: 750,
      seconds: 720,
    });
  });

  it('groups runs that look alike, the hungriest first', () => {
    const groups = group([run(1800, 3), run(750, 20), run(1810, 4), run(760, 15)]);
    expect(groups.map((one) => one.length)).toEqual([2, 2]);
    expect(groups[0]?.map((one) => one.watts).sort()).toEqual([750, 760]);
  });

  it('suggests names that make sense', () => {
    expect(suggest([run(1900, 3)])[0]).toBe('Kettle');
    expect(suggest([run(750, 15)])[0]).toBe('Water pump');
  });

  it('counts units', () => {
    expect(units([run(1000, 60), run(500, 60)])).toBeCloseTo(1.5);
  });
});

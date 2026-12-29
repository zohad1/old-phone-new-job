import { describe, expect, it } from 'vitest';
import { type FilmOptions, FlashFinder, film } from '../src/index.ts';

const every = (gap: number, until: number) =>
  Array.from({ length: Math.floor((until - 1000) / gap) }, (_, i) => 1000 + i * gap);

function count(flashes: number[], until: number, options: Partial<FilmOptions> = {}) {
  const finder = new FlashFinder();
  const found: number[] = [];
  for (const { at, light } of film(flashes, until, { seed: 7, ...options })) {
    const flash = finder.push(at, light);
    if (flash !== null) found.push(flash);
  }
  return found;
}

describe('FlashFinder', () => {
  it.each([140, 450, 2250, 9000])('counts every flash, one every %i ms', (gap) => {
    const flashes = every(gap, 120_000);
    expect(count(flashes, 121_000)).toHaveLength(flashes.length);
  });

  it('knows the moment of a flash to about half a picture', () => {
    const flashes = every(1000, 60_000);
    const errors = count(flashes, 61_000).map((at, i) => at - (flashes[i] as number) - 25);
    for (const error of errors) expect(Math.abs(error)).toBeLessThan(20);
  });

  it('does not count a lamp that is switched on and off', () => {
    const lamps = [{ start: 20_400, end: 40_700, adds: 70 }];
    const flashes = every(1500, 60_000);
    const found = count(flashes, 61_000, { lamps });
    expect(found.length).toBeLessThanOrEqual(flashes.length);
    expect(found.length).toBeGreaterThanOrEqual(flashes.length - 2);
  });

  it('sees nothing where there is nothing', () => {
    expect(count([], 300_000, { noise: 5 })).toHaveLength(0);
  });

  it('works when the light is hardly brighter than its surroundings', () => {
    const flashes = every(1000, 60_000);
    expect(count(flashes, 61_000, { dark: 150, bright: 30 })).toHaveLength(flashes.length);
  });
});

import { describe, expect, it } from 'vitest';
import { film, type News, Watcher } from '../src/index.ts';

/** Flashes of a home with 300 watts, and a kettle of 1,800 watts between two moments. */
function kettle(from: number, to: number, until: number) {
  const flashes: number[] = [];
  for (let at = 500; at < until; ) {
    flashes.push(at);
    at += 3.6e9 / (10_000 * (at >= from && at < to ? 2100 : 300));
  }
  return flashes;
}

function watch(flashes: number[], until: number) {
  const watcher = new Watcher(10_000);
  const news: News[] = [];
  for (const { at, light } of film(flashes, until, { seed: 9 })) news.push(watcher.look(at, light));
  return { watcher, news };
}

describe('Watcher', () => {
  it('sees a kettle from pictures alone', () => {
    const { news, watcher } = watch(kettle(20_000, 50_000, 70_000), 70_000);
    const runs = news.flatMap((one) => one.run ?? []);
    expect(runs).toHaveLength(1);
    expect(runs[0]?.watts).toBeGreaterThan(1650);
    expect(runs[0]?.watts).toBeLessThan(1950);
    expect(Math.abs((runs[0]?.end ?? 0) - 50_000)).toBeLessThan(2500);
    expect(watcher.on).toHaveLength(0);
  });

  it('shows no power during a cut, and starts again after it', () => {
    const { watcher } = watch(kettle(20_000, 90_000, 30_000), 30_000);
    expect(watcher.on).toHaveLength(1);
    watcher.charger(false, 30_100);
    expect(watcher.watts(31_000)).toBe(0);
    expect(watcher.on).toHaveLength(0);
    expect(watcher.charger(true, 90_000).cut).toEqual({ start: 30_100, end: 90_000 });
    expect(watcher.watts(90_001)).toBeNull();
  });

  it('forgets what was on when nobody was watching', () => {
    const { watcher } = watch(kettle(20_000, 90_000, 30_000), 30_000);
    watcher.look(3_600_000, 40);
    expect(watcher.on).toHaveLength(0);
  });
});

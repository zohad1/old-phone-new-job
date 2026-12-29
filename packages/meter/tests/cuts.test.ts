import { describe, expect, it } from 'vitest';
import { CutFinder } from '../src/index.ts';

describe('CutFinder', () => {
  it('writes down a power cut', () => {
    const finder = new CutFinder();
    finder.charger(false, 1000);
    expect(finder.now).toEqual({ start: 1000, end: null });
    expect(finder.charger(true, 61_000)).toEqual({ start: 1000, end: 61_000 });
    expect(finder.now).toBeNull();
  });

  it('knows that a flashing meter has power, so somebody took the phone', () => {
    const finder = new CutFinder();
    finder.charger(false, 1000);
    finder.flash(2000);
    finder.flash(3000);
    expect(finder.now).not.toBeNull();
    finder.flash(9000);
    finder.flash(12_000);
    expect(finder.now).toBeNull();
    expect(finder.charger(true, 61_000)).toBeNull();
    finder.charger(false, 100_000);
    expect(finder.now).toEqual({ start: 100_000, end: null });
  });
});

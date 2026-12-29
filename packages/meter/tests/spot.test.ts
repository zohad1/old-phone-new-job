import { describe, expect, it } from 'vitest';
import { dice, SpotFinder } from '../src/index.ts';

/** Twelve seconds of small pictures with noise, and whatever `draw` puts on them. */
function find(draw: (picture: Uint8Array, at: number) => void) {
  const d = dice(4);
  const finder = new SpotFinder(48);
  for (let at = 0; at < 12_000; at += 33) {
    const picture = Uint8Array.from({ length: 48 }, () => 60 + 2 * d.normal());
    draw(picture, at);
    finder.push(at, picture);
  }
  return finder.find();
}

describe('SpotFinder', () => {
  it('finds the light that blinks', () => {
    expect(
      find((picture, at) => {
        if (at % 1700 < 60) picture[29] = 140;
      }),
    ).toBe(29);
  });

  it('prefers the light to a hand that passes', () => {
    expect(
      find((picture, at) => {
        if (at % 1700 < 60) picture[29] = 110;
        if (at > 5000 && at < 6500) picture.fill(200, 0, 12);
      }),
    ).toBe(29);
  });

  it('finds nothing in a picture without a blinking light', () => {
    expect(find(() => {})).toBeNull();
  });
});

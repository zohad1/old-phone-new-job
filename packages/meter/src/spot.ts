import { median } from './math.ts';

/** Seconds of pictures that are kept, long enough for a meter in a quiet home. */
const KEEP = 12_000;

/**
 * Finds the light by itself. The picture is cut into cells, and the meter's light is the cell that
 * is dark nearly all the time and jumps up for a moment, again and again.
 */
export class SpotFinder {
  readonly cells: number;
  #times: number[] = [];
  #pictures: Uint8Array[] = [];

  constructor(cells: number) {
    this.cells = cells;
  }

  /** Takes the brightness of every cell in one picture. */
  push(at: number, picture: Uint8Array) {
    this.#times.push(at);
    this.#pictures.push(picture.slice());
    while (at - (this.#times[0] as number) > KEEP) {
      this.#times.shift();
      this.#pictures.shift();
    }
  }

  /** The cell with the light, or null while nothing blinks clearly. */
  find(): number | null {
    if (this.#pictures.length < 60) return null;
    let best = -1;
    let most = 0;
    for (let cell = 0; cell < this.cells; cell++) {
      const score = this.#score(cell);
      if (score > most) {
        most = score;
        best = cell;
      }
    }
    return best >= 0 ? best : null;
  }

  #score(cell: number): number {
    const lights = this.#pictures.map((picture) => picture[cell] as number);
    const dark = median(lights);
    const top = Math.max(...lights);
    const step = (top - dark) / 2;
    if (step < 6) return 0;
    let flashes = 0;
    let lit = 0;
    let long = 0;
    let streak = 0;
    for (const light of lights) {
      if (light > dark + step) {
        if (streak === 0) flashes += 1;
        streak += 1;
        lit += 1;
        long = Math.max(long, streak);
      } else streak = 0;
    }
    // A hand or a lamp stays longer than a flash, and passes only once.
    if (flashes < 2 || long > 12 || lit > lights.length / 2) return 0;
    const jitter = median(lights.map((light) => Math.abs(light - dark)));
    return (top - dark) / (4 + jitter);
  }
}

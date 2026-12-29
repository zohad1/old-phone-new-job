import { median, quantile } from './math.ts';

/** How much of the recent past counts as "now", in milliseconds. */
const MEMORY = 3000;
/** Anything brighter for longer is a lamp or daylight, not the light of a meter. */
const LONGEST_FLASH = 400;
/** Pictures needed before the dark level is known. */
const WARM_UP = 10;
/** Pictures between two measurements of the dark level. */
const RECHECK = 8;
/** Smallest difference that counts, on the camera's scale of 0 to 255. */
const SMALLEST = 4;

interface Glow {
  start: number;
  peak: number;
  weight: number;
  moment: number;
}

/**
 * Finds the flashes of a meter in the brightness of one small spot.
 *
 * The dark level is learnt all the time, so a lamp that is switched on in the same room moves the
 * level and is not counted.
 */
export class FlashFinder {
  #times: number[] = [];
  #lights: number[] = [];
  #heights: number[] = [];
  #glow: Glow | null = null;
  #darkerSince: number | null = null;
  #level = { dark: 0, noise: 1 };
  #age = 0;

  constructor(height = 0) {
    if (height > 0) this.#heights.push(height);
  }

  /** How far a flash rises above the dark level, or 0 before the first one. */
  get height(): number {
    return this.#heights.length ? median(this.#heights) : 0;
  }

  /** Takes one picture. Gives the moment of a flash as soon as that flash is over. */
  push(at: number, light: number): number | null {
    while (this.#times.length && at - (this.#times[0] as number) > MEMORY) {
      this.#times.shift();
      this.#lights.shift();
    }
    if (this.#lights.length < WARM_UP) {
      this.#remember(at, light);
      return null;
    }

    if (this.#age-- <= 0) this.#measure();
    const { dark, noise } = this.#level;
    const step = Math.max(SMALLEST, 6 * noise, 0.4 * this.height);

    if (light > dark + step) {
      this.#darkerSince = null;
      this.#grow(at, light - dark);
      if (this.#glow && at - this.#glow.start > LONGEST_FLASH) this.#forget();
      return null;
    }

    const glow = this.#glow;
    this.#glow = null;
    if (light < dark - Math.max(SMALLEST, 6 * noise)) {
      this.#darkerSince ??= at;
      if (at - this.#darkerSince > 200) this.#forget();
    } else {
      this.#darkerSince = null;
      this.#remember(at, light);
    }
    if (!glow) return null;

    this.#heights.push(glow.peak);
    if (this.#heights.length > 9) this.#heights.shift();
    return glow.moment / glow.weight;
  }

  /** Sorting is slow on an old phone, so the dark level is measured only a few times a second. */
  #measure() {
    const dark = quantile(this.#lights, 0.4);
    const noise = Math.max(0.5, (dark - quantile(this.#lights, 0.05)) / 1.39);
    this.#level = { dark, noise };
    this.#age = RECHECK;
  }

  #grow(at: number, above: number) {
    this.#glow ??= { start: at, peak: 0, weight: 0, moment: 0 };
    this.#glow.peak = Math.max(this.#glow.peak, above);
    this.#glow.weight += above;
    this.#glow.moment += above * at;
  }

  #remember(at: number, light: number) {
    this.#times.push(at);
    this.#lights.push(light);
  }

  /** The room has changed, so the dark level has to be learnt again. */
  #forget() {
    this.#times = [];
    this.#lights = [];
    this.#age = 0;
    this.#glow = null;
    this.#darkerSince = null;
  }
}

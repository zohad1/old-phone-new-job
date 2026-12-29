import { median } from './math.ts';

/** Something was switched on (positive) or off (negative). */
export interface Step {
  at: number;
  watts: number;
}

/** Smallest change that is reported, in watts and as a part of the power around it. */
const SMALLEST_WATTS = 200;
const SMALLEST_SHARE = 0.12;

/** Two flashes with this many milliseconds between them mean this many watts. */
export const wattsFor = (gap: number, flashesPerUnit: number) => 3.6e9 / (flashesPerUnit * gap);

/**
 * Turns flashes into watts, and finds the moments when the power jumps.
 *
 * Every jump is judged from the middle of three gaps before and three gaps after it. So one missed
 * flash does not look like an appliance.
 */
export class PowerFinder {
  readonly flashesPerUnit: number;
  #last: number | null = null;
  #power: number[] = [];
  #times: number[] = [];
  #jump: Step | null = null;

  constructor(flashesPerUnit: number) {
    this.flashesPerUnit = flashesPerUnit;
  }

  /** Takes the next flash. Gives a step two or more flashes after it has happened. */
  push(at: number): Step | null {
    const last = this.#last;
    this.#last = at;
    if (last === null || at <= last) return null;
    this.#power.push(wattsFor(at - last, this.flashesPerUnit));
    this.#times.push(at);
    if (this.#power.length < 6) return null;
    const first = this.#power.length === 6;
    if (this.#power.length > 6) {
      this.#power.shift();
      this.#times.shift();
    }

    // Right after the start there are no earlier gaps to compare with, so the oldest one decides.
    const before = first ? (this.#power[0] as number) : median(this.#power.slice(0, 3));
    const after = median(this.#power.slice(3));
    const watts = after - before;
    const enough = Math.max(SMALLEST_WATTS, SMALLEST_SHARE * Math.max(before, after));
    const jump = this.#jump;
    if (Math.abs(watts) <= enough) {
      this.#jump = null;
      return jump;
    }
    const here = { at: this.#moment(before, after), watts };
    if (jump && Math.sign(jump.watts) !== Math.sign(watts)) {
      this.#jump = here;
      return jump;
    }
    if (!jump || Math.abs(watts) > Math.abs(jump.watts)) this.#jump = here;
    return null;
  }

  /**
   * The gap in which the power changed is longer than the new gaps and shorter than the old ones.
   * How much longer tells when it happened, which matters if there are 20 seconds between flashes.
   */
  #moment(before: number, after: number): number {
    const last = this.#times[2] as number;
    const gap = (this.#times[3] as number) - last;
    const perFlash = wattsFor(1, this.flashesPerUnit);
    const old = (gap * after - perFlash) / (after - before);
    return last + Math.min(gap, Math.max(0, old));
  }

  /** The power now. When the next flash is late, the power must have dropped. */
  watts(now: number): number | null {
    if (this.#last === null || this.#power.length === 0) return null;
    const usual = median(this.#power.slice(-3));
    const atMost = wattsFor(Math.max(1, now - this.#last), this.flashesPerUnit);
    return Math.min(usual, atMost);
  }

  /** After a pause in watching, the time since the last flash says nothing about the power. */
  pause() {
    this.#last = null;
    this.#power = [];
    this.#times = [];
    this.#jump = null;
  }
}

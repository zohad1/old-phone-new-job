import type { Step } from './power.ts';

/** Something was on from start to end. */
export interface Run {
  start: number;
  end: number;
  watts: number;
}

export interface Open {
  start: number;
  watts: number;
}

const HOUR = 3_600_000;
/** Nothing in a home stays on this long and then shows a clear step. */
const LONGEST = 14 * HOUR;

/** Pairs every "on" with its "off". */
export class RunFinder {
  #open: Open[] = [];
  #low = 0;

  /** What is on now, the newest last. */
  get open(): readonly Open[] {
    return this.#open;
  }

  /** Takes a step. Gives a run when the step was the end of one. */
  push(step: Step): Run | null {
    this.#open = this.#open.filter((open) => step.at - open.start < LONGEST);
    if (step.watts > 0) {
      this.#open.push({ start: step.at, watts: step.watts });
      return null;
    }
    const off = -step.watts;
    let best = -1;
    let least = Number.POSITIVE_INFINITY;
    this.#open.forEach((open, index) => {
      const apart = Math.abs(off - open.watts);
      if (apart > 0.15 * open.watts + 30) return;
      const cost = apart / open.watts + (step.at - open.start) / (20 * HOUR);
      if (cost < least) {
        least = cost;
        best = index;
      }
    });
    if (best < 0) return null;
    const [open] = this.#open.splice(best, 1);
    if (!open) return null;
    return { start: open.start, end: step.at, watts: (open.watts + off) / 2 };
  }

  /**
   * Tells the power now and then. Something that needs more than the whole home uses cannot be on:
   * its "off" was missed. It is dropped, because nobody knows when it ended.
   */
  check(watts: number) {
    const possible = (open: Open) => open.watts * 0.8 <= watts;
    if (this.#open.every(possible)) {
      this.#low = 0;
      return;
    }
    this.#low += 1;
    if (this.#low >= 9) {
      this.#open = this.#open.filter(possible);
      this.#low = 0;
    }
  }

  clear() {
    this.#open = [];
    this.#low = 0;
  }
}

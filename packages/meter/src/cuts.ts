export interface Cut {
  start: number;
  /** Null while the power is still out. */
  end: number | null;
}

/** A meter without power cannot flash. This many flashes prove that only the charger was pulled. */
const PROOF = 2;
/** Flashes that were already on their way when the charger stopped. */
const GRACE = 3000;

/**
 * Keeps a diary of power cuts. The phone's charger says when the power goes, and the meter says
 * whether that is true or somebody has only taken the phone.
 */
export class CutFinder {
  #since: number | null = null;
  #flashes = 0;
  #pulled = false;

  /** The power cut that seems to be going on. */
  get now(): Cut | null {
    return this.#since !== null && !this.#pulled ? { start: this.#since, end: null } : null;
  }

  /** The charger stopped or started. Gives a power cut when it is over. */
  charger(on: boolean, at: number): Cut | null {
    if (!on) {
      this.#since ??= at;
      return null;
    }
    const cut = this.now;
    this.#since = null;
    this.#flashes = 0;
    this.#pulled = false;
    return cut ? { start: cut.start, end: at } : null;
  }

  flash(at: number) {
    if (this.#since === null || at - this.#since < GRACE) return;
    this.#flashes += 1;
    if (this.#flashes >= PROOF) this.#pulled = true;
  }
}

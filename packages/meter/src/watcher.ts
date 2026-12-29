import { type Cut, CutFinder } from './cuts.ts';
import { FlashFinder } from './flash.ts';
import { PowerFinder } from './power.ts';
import { type Open, type Run, RunFinder } from './runs.ts';

export interface News {
  flash?: number;
  run?: Run;
  cut?: Cut;
}

/** No picture for this long means that the phone was not watching. */
const GAP = 5000;

/** Everything between the camera and the diary: pictures go in, news comes out. */
export class Watcher {
  readonly flashesPerUnit: number;
  #flash = new FlashFinder();
  #power: PowerFinder;
  #runs = new RunFinder();
  #cuts = new CutFinder();
  #last: number | null = null;

  constructor(flashesPerUnit: number) {
    this.flashesPerUnit = flashesPerUnit;
    this.#power = new PowerFinder(flashesPerUnit);
  }

  /** Takes the brightness of the light in one picture. */
  look(at: number, light: number): News {
    if (this.#last !== null && at - this.#last > GAP) this.pause();
    this.#last = at;
    const flash = this.#flash.push(at, light);
    if (flash === null) return {};

    const news: News = { flash };
    this.#cuts.flash(flash);
    const step = this.#power.push(flash);
    const run = step && this.#runs.push(step);
    if (run) news.run = run;
    this.#runs.check(this.#power.watts(flash) ?? Number.POSITIVE_INFINITY);
    return news;
  }

  /** The phone's charger got or lost its power. */
  charger(on: boolean, at: number): News {
    const cut = this.#cuts.charger(on, at);
    if (!on || cut) this.pause();
    return cut ? { cut } : {};
  }

  watts(now: number): number | null {
    return this.#cuts.now ? 0 : this.#power.watts(now);
  }

  get on(): readonly Open[] {
    return this.#runs.open;
  }

  get cut(): Cut | null {
    return this.#cuts.now;
  }

  /** Whatever was on may have ended while nobody watched. */
  pause() {
    this.#power.pause();
    this.#runs.clear();
    this.#flash = new FlashFinder(this.#flash.height);
  }
}

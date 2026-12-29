import {
  type Alert,
  type Appliance,
  alerts,
  type Cut,
  learn,
  type Month,
  month,
  type Open,
  type Run,
  SLOT,
  type Slot,
  usualSeconds,
  Watcher,
} from '@old-phone/meter';
import { create } from 'zustand';
import type { Settings } from './lib/diary.ts';
import * as diary from './lib/diary.ts';
import { eachPicture, type Picture, spotReader } from './lib/frames.ts';
import { send } from './lib/notify.ts';
import { beep, stayAwake, watchCharger } from './lib/phone.ts';
import { words } from './lib/words.ts';

export interface Live {
  watts: number | null;
  on: readonly Open[];
  cut: Cut | null;
  /** Moment of the last flash, and how many there were since the start. */
  flash: number | null;
  flashes: number;
  since: number;
}

export interface Notice {
  key: string;
  at: number;
  kind: Alert['kind'];
  text: string;
}

interface State {
  ready: boolean;
  /** The home that does not exist is on the screen. Nothing of it is saved. */
  demo: boolean;
  settings: Settings | null;
  slots: Slot[];
  runs: Run[];
  cuts: Cut[];
  appliances: Appliance[];
  live: Live | null;
  notices: Notice[];
}

const EMPTY = { settings: null, slots: [], runs: [], cuts: [], appliances: [] };

export const useStore = create<State>(() => ({
  ...EMPTY,
  ready: false,
  demo: false,
  live: null,
  notices: [],
}));

const { getState: get, setState: set } = useStore;
const sent = new Set<string>();

export async function loadDiary() {
  try {
    const { sent: keys, ...saved } = await diary.load();
    for (const key of keys) sent.add(key);
    set({ ...saved, ready: true, demo: false });
  } catch {
    // A private window without storage. The app still works until it is closed.
    set({ ...EMPTY, ready: true, demo: false });
  }
}

export async function showDemo() {
  const { demoHome } = await import('./lib/demo.ts');
  set({ ...demoHome(Date.now()), demo: true, ready: true, notices: [] });
}

export async function eraseAll() {
  stop?.();
  await diary.erase();
  sent.clear();
  set({ ...EMPTY, demo: false, notices: [] });
}

/** Saves, unless this is the demo. A full disk must not stop the counting. */
function keep(work: () => Promise<unknown>) {
  if (!get().demo) void work().catch(() => undefined);
}

export function changeSettings(settings: Settings) {
  set({ settings });
  keep(() => diary.saveSettings(settings));
}

export function putAppliance(appliance: Appliance) {
  const others = get().appliances.filter((one) => one.id !== appliance.id);
  set({ appliances: [...others, appliance] });
  keep(() => diary.saveAppliance(appliance));
}

export function dropAppliance(id: string) {
  set({ appliances: get().appliances.filter((one) => one.id !== id) });
  keep(() => diary.removeAppliance(id));
}

/** Gives a name to runs that look alike. */
export function nameRuns(name: string, runs: readonly Run[]) {
  putAppliance(learn(crypto.randomUUID(), name.trim(), runs));
}

/** Gives a name to something that is on right now. */
export function nameOpen(name: string, open: Open) {
  putAppliance({
    id: crypto.randomUUID(),
    name: name.trim(),
    watts: Math.round(open.watts),
    seconds: usualSeconds(name),
  });
}

export function currentMonth(now: number): Month | null {
  const { settings, slots, runs, cuts, appliances } = get();
  if (!settings) return null;
  return month({ slots, runs, cuts, appliances }, settings.bill, settings.flashesPerUnit, now);
}

export const dismiss = (key: string) =>
  set({ notices: get().notices.filter((notice) => notice.key !== key) });

function warn(now: number) {
  const { settings, live, appliances } = get();
  const view = currentMonth(now);
  if (!settings || !live || !view) return;
  const { bill, channel } = settings;
  for (const alert of alerts(live.on, appliances, { plan: bill, forecast: view.forecast }, now)) {
    if (sent.has(alert.key)) continue;
    sent.add(alert.key);
    keep(() => diary.saveSent(alert.key));
    const text = words(alert, bill.limit);
    set({ notices: [{ key: alert.key, at: now, kind: alert.kind, text }, ...get().notices] });
    beep();
    if (channel) void send(channel, text, alert.kind === 'left-on');
  }
}

function countSlot(at: number, flashes: number, watched: number) {
  const { slots } = get();
  const start = Math.floor(at / SLOT) * SLOT;
  const last = slots.at(-1);
  const slot =
    last?.at === start
      ? { at: start, flashes: last.flashes + flashes, watched: last.watched + watched }
      : { at: start, flashes, watched };
  set({ slots: [...(last?.at === start ? slots.slice(0, -1) : slots), slot] });
  keep(() => diary.saveSlot(slot));
}

let stop: (() => void) | null = null;

export const stopWatching = () => stop?.();

/** Starts to count. It goes on while other parts of the app are open. */
export function startWatching(picture: Picture, onStop: () => void) {
  stop?.();
  const { settings, demo } = get();
  if (!settings || demo) return;
  const watcher = new Watcher(settings.flashesPerUnit);
  const read = spotReader();
  const since = Date.now();
  let flashes = 0;
  let flash: number | null = null;
  let waiting = 0;
  let saved = since;
  let pictures = 0;

  const show = () => {
    const now = Date.now();
    set({
      live: {
        watts: watcher.watts(now),
        on: [...watcher.on],
        cut: watcher.cut,
        flash,
        flashes,
        since,
      },
    });
  };
  const save = () => {
    const now = Date.now();
    // Only the time in which pictures arrived counts as watched.
    if (pictures > 0) countSlot(now, waiting, Math.min(30, (now - saved) / 1000));
    waiting = 0;
    pictures = 0;
    saved = now;
  };

  const spot = settings.spot;
  const stopPictures = eachPicture(picture, (at) => {
    pictures += 1;
    const news = watcher.look(at, read(picture, spot));
    if (news.flash === undefined) return;
    flashes += 1;
    waiting += 1;
    flash = news.flash;
    const { run } = news;
    if (run) {
      set({ runs: [...get().runs, run] });
      keep(() => diary.saveRun(run));
    }
    show();
  });
  const stopCharger = watchCharger((on) => {
    const { cut } = watcher.charger(on, Date.now());
    if (cut) {
      set({ cuts: [...get().cuts, cut] });
      keep(() => diary.saveCut(cut));
    }
    show();
  });
  const sleep = stayAwake();
  const second = setInterval(show, 1000);
  const often = setInterval(() => {
    save();
    warn(Date.now());
  }, 15_000);
  window.addEventListener('pagehide', save);
  show();

  stop = () => {
    stop = null;
    stopPictures();
    stopCharger();
    sleep();
    clearInterval(second);
    clearInterval(often);
    window.removeEventListener('pagehide', save);
    save();
    set({ live: null });
    onStop();
  };
}

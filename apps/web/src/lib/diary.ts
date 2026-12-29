import type { Appliance, Bill, Cut, Run, Slot } from '@old-phone/meter';
import { type DBSchema, type IDBPDatabase, openDB } from 'idb';
import type { Spot } from './frames.ts';

export interface Settings {
  flashesPerUnit: number;
  bill: Bill;
  currency: string;
  spot: Spot;
  /** Channel for warnings on another phone, or empty. */
  channel: string;
}

interface Schema extends DBSchema {
  slots: { key: number; value: Slot };
  runs: { key: number; value: Run };
  cuts: { key: number; value: Cut };
  appliances: { key: string; value: Appliance };
  settings: { key: 'settings'; value: Settings };
  sent: { key: string; value: number };
}

export interface Saved {
  settings: Settings | null;
  slots: Slot[];
  runs: Run[];
  cuts: Cut[];
  appliances: Appliance[];
  sent: string[];
}

let opened: Promise<IDBPDatabase<Schema>> | null = null;

function open() {
  opened ??= openDB<Schema>('old-phone', 1, {
    upgrade(db) {
      db.createObjectStore('slots', { keyPath: 'at' });
      db.createObjectStore('runs', { keyPath: 'start' });
      db.createObjectStore('cuts', { keyPath: 'start' });
      db.createObjectStore('appliances', { keyPath: 'id' });
      db.createObjectStore('settings');
      db.createObjectStore('sent');
    },
  });
  return opened;
}

export async function load(): Promise<Saved> {
  const db = await open();
  const [settings, slots, runs, cuts, appliances, sent] = await Promise.all([
    db.get('settings', 'settings'),
    db.getAll('slots'),
    db.getAll('runs'),
    db.getAll('cuts'),
    db.getAll('appliances'),
    db.getAllKeys('sent'),
  ]);
  return { settings: settings ?? null, slots, runs, cuts, appliances, sent };
}

export const saveSlot = async (slot: Slot) => (await open()).put('slots', slot);
export const saveRun = async (run: Run) => (await open()).put('runs', run);
export const saveCut = async (cut: Cut) => (await open()).put('cuts', cut);
export const saveAppliance = async (one: Appliance) => (await open()).put('appliances', one);
export const removeAppliance = async (id: string) => (await open()).delete('appliances', id);
export const saveSettings = async (settings: Settings) =>
  (await open()).put('settings', settings, 'settings');
export const saveSent = async (key: string) => (await open()).put('sent', Date.now(), key);

export async function erase() {
  const db = await open();
  const stores = ['slots', 'runs', 'cuts', 'appliances', 'settings', 'sent'] as const;
  const work = db.transaction(stores, 'readwrite');
  await Promise.all([...stores.map((store) => work.objectStore(store).clear()), work.done]);
}

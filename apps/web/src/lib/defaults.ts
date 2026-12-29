import { midnight } from '@old-phone/meter';
import type { Settings } from './diary.ts';

/** Starting values for a new home. The owner replaces all of them during the setup. */
export function newSettings(now: number): Settings {
  const day = new Date(midnight(now));
  return {
    flashesPerUnit: 3200,
    currency: 'Rs',
    spot: { x: 0.5, y: 0.5 },
    channel: '',
    bill: {
      start: new Date(day.getFullYear(), day.getMonth(), 1).getTime(),
      days: 30,
      limit: 200,
      price: 0,
      priceOver: 0,
      allUnits: true,
      atBill: 0,
      reading: { at: now, value: 0 },
    },
  };
}

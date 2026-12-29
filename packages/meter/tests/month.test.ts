import { describe, expect, it } from 'vitest';
import {
  type Appliance,
  alerts,
  type Bill,
  type Diary,
  days,
  midnight,
  month,
  patience,
  SLOT,
  type Slot,
  unitsSince,
} from '../src/index.ts';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const start = midnight(new Date(2026, 2, 2, 12).getTime());
const pump: Appliance = { id: 'p', name: 'Water pump', watts: 750, seconds: 900 };

/** Ten days with 8 units a day at 1,000 flashes per unit. */
const slots: Slot[] = Array.from({ length: 1440 }, (_, i) => ({
  at: start + i * SLOT,
  flashes: 8000 / 144,
  watched: 600,
}));
const bill: Bill = {
  start,
  days: 30,
  limit: 200,
  price: 10,
  priceOver: 30,
  allUnits: true,
  atBill: 5000,
  reading: { at: start, value: 5000 },
};
const diary: Diary = {
  slots,
  appliances: [pump],
  cuts: [
    { start: start - DAY, end: start - DAY + HOUR },
    { start: start + HOUR, end: start + 2 * HOUR },
  ],
  runs: [
    { start: start + HOUR, end: start + 2 * HOUR, watts: 750 },
    { start: start + 5 * HOUR, end: start + 5 * HOUR + 180_000, watts: 1800 },
    { start: start - 2 * DAY, end: start - 2 * DAY + HOUR, watts: 750 },
  ],
};
const now = start + 10 * DAY;

describe('month', () => {
  it('adds up what was used, and looks ahead', () => {
    const view = month(diary, bill, 1000, now);
    expect(view.used).toBeCloseTo(80);
    expect(view.forecast.atEnd).toBeCloseTo(240);
    expect(view.forecast.passedAt).toBeCloseTo(start + 25 * DAY, -4);
  });

  it('trusts the number on the meter more than its own counting', () => {
    const read = { ...bill, reading: { at: start + 5 * DAY, value: 5050 } };
    expect(month(diary, read, 1000, now).used).toBeCloseTo(90);
  });

  it('knows what each appliance used, and what has no name yet', () => {
    const view = month(diary, bill, 1000, now);
    expect(view.eaters).toHaveLength(1);
    expect(view.eaters[0]?.units).toBeCloseTo(0.75);
    expect(view.unknown).toHaveLength(1);
    expect(view.small).toBeCloseTo(80 - 0.75 - 0.09);
    expect(view.cuts).toHaveLength(1);
  });

  it('counts part of the ten minutes in which somebody read the meter', () => {
    expect(unitsSince(slots.slice(0, 1), start + SLOT / 2, 1000)).toBeCloseTo(0.0278, 3);
  });

  it('does not take a day for cheap when the phone was only there for half of it', () => {
    const half = slots.filter((slot) => new Date(slot.at).getHours() < 12);
    expect(days(half, 1000)[0]?.units).toBeCloseTo(4);
    expect(month({ ...diary, slots: half }, bill, 1000, now).forecast.perDay).toBeCloseTo(8);
  });
});

describe('alerts', () => {
  const view = month(diary, bill, 1000, now).forecast;

  it('says that the pump was left on, once', () => {
    const open = [{ start: now - 50 * 60_000, watts: 740 }];
    const first = alerts(open, [pump], { plan: bill, forecast: view }, now);
    const later = alerts(open, [pump], { plan: bill, forecast: view }, now + 60_000);
    expect(first[0]).toMatchObject({ kind: 'left-on', minutes: 50 });
    expect(later[0]?.key).toBe(first[0]?.key);
    expect(
      alerts([{ start: now - 60_000, watts: 740 }], [pump], { plan: bill, forecast: view }, now),
    ).toHaveLength(1);
  });

  it('uses the time that the owner has set', () => {
    expect(patience(pump)).toBe(45);
    expect(patience({ ...pump, alarm: 20 })).toBe(20);
  });

  it('warns about the limit in three steps', () => {
    const kinds = [80, 193, 201].map(
      (used) => alerts([], [], { plan: bill, forecast: { ...view, used } }, now)[0]?.kind,
    );
    expect(kinds).toEqual(['will-pass', 'nearly', 'passed']);
    expect(alerts([], [], { plan: { ...bill, limit: 0 }, forecast: view }, now)).toHaveLength(0);
  });
});

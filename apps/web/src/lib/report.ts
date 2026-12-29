import { type Diary, days, type Month, midnight, sum } from '@old-phone/meter';
import type { Settings } from './diary.ts';

/** What fits on a QR code: the month in a few hundred letters. */
export interface Report {
  at: number;
  used: number;
  atEnd: number;
  limit: number;
  passedAt: number | null;
  end: number;
  price: number;
  currency: string;
  eaters: { name: string; units: number; hours: number }[];
  small: number;
  days: number[];
  cuts: { count: number; hours: number };
}

type Packed = [
  1,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  string,
  [string, number, number][],
  number,
  number[],
  number,
  number,
];

const MINUTE = 60_000;
const tenth = (value: number) => Math.round(value * 10) / 10;

export function report(
  view: Month,
  settings: Settings,
  diary: Pick<Diary, 'slots'>,
  price: number,
  now: number,
): Report {
  const { bill } = settings;
  return {
    at: now,
    used: view.used,
    atEnd: view.forecast.atEnd,
    limit: bill.limit,
    passedAt: view.forecast.passedAt,
    end: bill.start + bill.days * 1440 * MINUTE,
    price,
    currency: settings.currency,
    eaters: view.eaters.slice(0, 8).map((one) => ({
      name: one.appliance.name,
      units: one.units,
      hours: one.seconds / 3600,
    })),
    small: view.small,
    days: days(diary.slots, settings.flashesPerUnit)
      .filter((day) => day.at < midnight(now))
      .slice(-14)
      .map((day) => day.units),
    cuts: {
      count: view.cuts.length,
      hours: sum(view.cuts.map((cut) => ((cut.end ?? now) - cut.start) / 3_600_000)),
    },
  };
}

const through = async (bytes: Uint8Array<ArrayBuffer>, change: GenericTransformStream) =>
  new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(change)).arrayBuffer());

/** The part of the address after the #. Browsers never send it to a server. */
export async function pack(one: Report): Promise<string> {
  const packed: Packed = [
    1,
    Math.round(one.at / MINUTE),
    tenth(one.used),
    tenth(one.atEnd),
    one.limit,
    one.passedAt === null ? 0 : Math.round(one.passedAt / MINUTE),
    Math.round(one.end / MINUTE),
    Math.round(one.price),
    one.currency,
    one.eaters.map((eater) => [eater.name.slice(0, 30), tenth(eater.units), tenth(eater.hours)]),
    tenth(one.small),
    one.days.map(tenth),
    one.cuts.count,
    tenth(one.cuts.hours),
  ];
  const bytes = await through(
    new TextEncoder().encode(JSON.stringify(packed)),
    new CompressionStream('deflate-raw'),
  );
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

/** Null if the address is damaged. */
export async function unpack(text: string): Promise<Report | null> {
  try {
    const raw = atob(text.replaceAll('-', '+').replaceAll('_', '/'));
    const bytes = Uint8Array.from(raw, (letter) => letter.charCodeAt(0));
    const plain = await through(bytes, new DecompressionStream('deflate-raw'));
    const p = JSON.parse(new TextDecoder().decode(plain)) as Packed;
    if (p[0] !== 1 || p.length !== 14) return null;
    return {
      at: p[1] * MINUTE,
      used: p[2],
      atEnd: p[3],
      limit: p[4],
      passedAt: p[5] ? p[5] * MINUTE : null,
      end: p[6] * MINUTE,
      price: p[7],
      currency: String(p[8]),
      eaters: p[9].map(([name, units, hours]) => ({ name, units, hours })),
      small: p[10],
      days: p[11],
      cuts: { count: p[12], hours: p[13] },
    };
  } catch {
    return null;
  }
}

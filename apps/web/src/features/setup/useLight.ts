import { FlashFinder, SpotFinder, wattsFor } from '@old-phone/meter';
import { type RefObject, useEffect, useState } from 'react';
import {
  COLUMNS,
  cellSpot,
  eachPicture,
  gridReader,
  ROWS,
  type Spot,
  spotReader,
} from '../../lib/frames.ts';

export interface Light {
  /** Flashes counted at the chosen spot, and the time between the last two. */
  count: number;
  flash: number | null;
  gap: number | null;
  /** A light that the phone has found by itself. */
  found: Spot | null;
}

const NOTHING: Light = { count: 0, flash: null, gap: null, found: null };

/** Looks for the light until there is a spot, then counts its flashes. */
export function useLight(
  video: RefObject<HTMLVideoElement | null>,
  on: boolean,
  spot: Spot | null,
) {
  const [light, setLight] = useState(NOTHING);

  useEffect(() => {
    const picture = video.current;
    setLight(NOTHING);
    if (!on || !picture) return;

    if (!spot) {
      const finder = new SpotFinder(COLUMNS * ROWS);
      const read = gridReader();
      let looked = 0;
      return eachPicture(picture, (at) => {
        finder.push(at, read(picture));
        if (at - looked < 1500) return;
        looked = at;
        const cell = finder.find();
        if (cell !== null) setLight({ ...NOTHING, found: cellSpot(cell) });
      });
    }

    const finder = new FlashFinder();
    const read = spotReader();
    return eachPicture(picture, (at) => {
      const flash = finder.push(at, read(picture, spot));
      if (flash === null) return;
      setLight((before) => ({
        ...before,
        count: before.count + 1,
        flash,
        gap: before.flash === null ? null : flash - before.flash,
      }));
    });
  }, [video, on, spot]);

  return light;
}

export const wattsNow = (light: Light, flashesPerUnit: number) =>
  light.gap === null ? null : wattsFor(light.gap, flashesPerUnit);

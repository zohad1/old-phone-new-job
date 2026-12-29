import type { ReactNode } from 'react';
import { watts as inWatts } from '../lib/format.ts';
import { Digits } from './Digits.tsx';
import styles from './Display.module.css';

interface Props {
  watts: number | null;
  /** Changes with every flash, so the light on the page blinks together with the meter. */
  flash: number | null;
  label?: string;
  children?: ReactNode;
}

/** The display of the meter: how much the home uses now, and one line below it. */
export function Display({ watts, flash, label = 'Now', children }: Props) {
  return (
    <div className={styles.display}>
      <p className={styles.label}>
        <span key={flash} className={styles.light} aria-hidden="true" />
        {label}
      </p>
      <p className={styles.number}>
        <Digits value={watts === null ? '-----' : inWatts(watts).replaceAll(',', '')} places={5} />
        <span className={styles.unit} aria-hidden="true">
          W
        </span>
        <span className={styles.words}>
          {watts === null ? 'Not known yet' : `${inWatts(watts)} watts`}
        </span>
      </p>
      <div className={styles.line}>{children}</div>
    </div>
  );
}

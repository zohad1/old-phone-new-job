import { duration, units } from '../lib/format.ts';
import styles from './Eaters.module.css';

export interface Row {
  name: string;
  units: number;
  /** Null for the sum of all small things. */
  seconds: number | null;
  cost: string | null;
}

/** Who ate how much. The longest bar is the hungriest. */
export function Eaters({ rows }: { rows: readonly Row[] }) {
  const most = Math.max(...rows.map((row) => row.units), 0.1);
  return (
    <ul className={styles.list}>
      {rows.map((row) => (
        <li key={row.name}>
          <div className={styles.name}>
            <b>{row.name}</b>
            <span>
              {units(row.units)} units{row.cost && `, ${row.cost}`}
            </span>
          </div>
          <div
            className={styles.bar}
            data-small={row.seconds === null || undefined}
            aria-hidden="true"
          >
            <div style={{ width: `${(100 * row.units) / most}%` }} />
          </div>
          <p>
            {row.seconds === null
              ? 'Fridge, fans, lights and chargers'
              : `On for ${duration(row.seconds)} in total`}
          </p>
        </li>
      ))}
    </ul>
  );
}

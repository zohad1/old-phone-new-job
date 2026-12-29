import { days, midnight, type Slot } from '@old-phone/meter';
import { shortDate } from '../../lib/format.ts';
import styles from './Days.module.css';
import home from './Home.module.css';

/** Units for each of the last days. The number is on the bar, so it needs no scale. */
export function Days({
  slots,
  flashesPerUnit,
}: {
  slots: readonly Slot[];
  flashesPerUnit: number;
}) {
  const last = days(slots, flashesPerUnit).slice(-14);
  if (last.length < 2) return null;
  const today = midnight(Date.now());
  const most = Math.max(...last.map((day) => day.units), 1);
  return (
    <section className={home.part}>
      <h2>Day by day</h2>
      <ol className={styles.days}>
        {last.map((day) => (
          <li key={day.at}>
            <span className={styles.date}>{shortDate(day.at)}</span>
            <span className={styles.bar} style={{ width: `${(70 * day.units) / most}%` }} />
            <span>
              {day.units.toFixed(1)}
              {day.at === today && ' so far'}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

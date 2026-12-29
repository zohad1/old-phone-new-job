import { date, units, whole } from '../lib/format.ts';
import styles from './MonthTape.module.css';

interface Props {
  used: number;
  atEnd: number;
  limit: number;
  passedAt: number | null;
  end: number;
  /** Price of the whole month at this speed, or null if it is not known. */
  price: string | null;
}

/** A measuring tape for the month: used, where it is going, and the limit. */
export function MonthTape({ used, atEnd, limit, passedAt, end, price }: Props) {
  const most = Math.max(limit * 1.15, atEnd * 1.05, used, 10);
  const place = (value: number) => `${(100 * value) / most}%`;
  const step = most > 600 ? 200 : most > 250 ? 100 : 50;
  const marks = Array.from({ length: Math.floor(most / step) + 1 }, (_, i) => i * step);
  return (
    <div>
      <p className={styles.news} data-warn={passedAt !== null || undefined}>
        {limit > 0 && used > limit
          ? `You have passed ${whole(limit)} units.`
          : passedAt !== null
            ? `You will pass ${whole(limit)} units on ${date(passedAt)}.`
            : limit > 0
              ? `You stay below ${whole(limit)} units this month.`
              : `About ${units(atEnd)} units this month.`}
      </p>
      <div className={styles.tape} aria-hidden="true">
        <div className={styles.soon} style={{ width: place(atEnd) }} />
        <div className={styles.used} style={{ width: place(used) }} />
        {limit > 0 && <div className={styles.limit} style={{ left: place(limit) }} />}
        {marks.map((mark) => (
          <span key={mark} className={styles.mark} style={{ left: place(mark) }}>
            {mark}
          </span>
        ))}
      </div>
      <dl className={styles.facts}>
        <div>
          <dt>Used so far</dt>
          <dd>{units(used)} units</dd>
        </div>
        <div>
          <dt>By {date(end)}</dt>
          <dd>about {units(atEnd)} units</dd>
        </div>
        {price && (
          <div>
            <dt>Without taxes</dt>
            <dd>about {price}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}

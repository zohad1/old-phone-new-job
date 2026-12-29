import { median, type Run, suggest, units } from '@old-phone/meter';
import { clock, duration, units as inUnits, shortDate, watts } from '../../lib/format.ts';
import { NameIt } from '../../parts/NameIt.tsx';
import { nameRuns } from '../../store.ts';
import home from './Home.module.css';
import styles from './Unknown.module.css';

const when = (run: Run) => `${shortDate(run.start)} at ${clock(run.start)}`;

/** Things that were on and have no name yet. The time helps to remember what it was. */
export function Unknown({ groups }: { groups: readonly Run[][] }) {
  return (
    <section className={home.part}>
      <h2>What was this?</h2>
      <ul className={styles.list}>
        {groups.slice(0, 3).map((runs) => {
          const last = runs.reduce((a, b) => (a.start > b.start ? a : b));
          return (
            <li key={last.start}>
              <h3>{watts(median(runs.map((run) => run.watts)))} watts</h3>
              <p>
                {runs.length === 1 ? 'Once' : `${runs.length} times`}, about{' '}
                {duration(median(runs.map((run) => (run.end - run.start) / 1000)))} each,{' '}
                {inUnits(units(runs))} units in all. The last time was {when(last)}.
              </p>
              <NameIt ideas={suggest(runs)} onName={(name) => nameRuns(name, runs)} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

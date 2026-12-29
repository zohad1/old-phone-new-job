import {
  type Appliance,
  type Open,
  type Run,
  suggest,
  usualSeconds,
  Watcher,
  whichIsOn,
  whichOne,
} from '@old-phone/meter';
import { useEffect, useMemo, useRef, useState } from 'react';
import { duration, watts as inWatts } from '../../lib/format.ts';
import { eachPicture, spotReader } from '../../lib/frames.ts';
import { Display } from '../../parts/Display.tsx';
import { NameIt } from '../../parts/NameIt.tsx';
import { BASE, drawMeter, LIGHT, PER_UNIT } from './meter.ts';
import styles from './Try.module.css';

const SWITCHES = [
  { name: 'Kettle', watts: 1800 },
  { name: 'Water pump', watts: 750 },
  { name: 'Mystery', watts: 1150 },
] as const;

/** The phone already knows two of the three. */
const KNOWN: Appliance[] = [
  { id: 'kettle', name: 'Kettle', watts: 1800, seconds: 200 },
  { id: 'pump', name: 'Water pump', watts: 750, seconds: 900 },
];

interface Seen {
  watts: number | null;
  flash: number | null;
  on: readonly Open[];
}

export function Try() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const load = useRef({ watts: BASE });
  const [switched, setSwitched] = useState<readonly string[]>([]);
  const [seen, setSeen] = useState<Seen>({ watts: null, flash: null, on: [] });
  const [runs, setRuns] = useState<Run[]>([]);
  const [known, setKnown] = useState(KNOWN);

  useEffect(() => {
    const picture = canvas.current;
    if (!picture) return;
    const stopDrawing = drawMeter(picture, load.current);
    const watcher = new Watcher(PER_UNIT);
    const read = spotReader();
    let flash: number | null = null;
    const show = () => setSeen({ watts: watcher.watts(Date.now()), flash, on: [...watcher.on] });
    const stop = eachPicture(picture, (at) => {
      const news = watcher.look(at, read(picture, LIGHT));
      const { run } = news;
      if (run) setRuns((before) => [run, ...before]);
      if (news.flash !== undefined) {
        flash = news.flash;
        show();
      }
    });
    const timer = setInterval(show, 500);
    return () => {
      stopDrawing();
      stop();
      clearInterval(timer);
    };
  }, []);

  const toggle = (name: string) => {
    const next = switched.includes(name)
      ? switched.filter((one) => one !== name)
      : [...switched, name];
    setSwitched(next);
    load.current.watts =
      BASE +
      SWITCHES.filter((one) => next.includes(one.name)).reduce((all, one) => all + one.watts, 0);
  };

  const stranger = seen.on.find((open) => !whichIsOn(open.watts, known));
  const ideas = useMemo(
    () => (stranger ? suggest([{ ...stranger, end: stranger.start + 150_000 }]) : []),
    [stranger],
  );
  const name = (text: string) => {
    if (!stranger) return;
    const watts = Math.round(stranger.watts);
    setKnown([...known, { id: text, name: text.trim(), watts, seconds: usualSeconds(text) }]);
  };

  return (
    <main className="page">
      <p>
        <a href="#/">Old Phone, New Job</a>
      </p>
      <h1 className={styles.title}>Switch something on. The phone only sees the light.</h1>
      <div className={styles.columns}>
        <section className={styles.home}>
          <h2>The home</h2>
          <canvas
            ref={canvas}
            width={480}
            height={300}
            role="img"
            aria-label="A pretend electricity meter with a blinking red light"
          />
          <fieldset className={styles.switches}>
            <legend>Switches</legend>
            {SWITCHES.map((one) => (
              <button
                key={one.name}
                type="button"
                role="switch"
                aria-checked={switched.includes(one.name)}
                onClick={() => toggle(one.name)}
              >
                <span>{one.name}</span>
                <span className={styles.rocker} aria-hidden="true" />
              </button>
            ))}
          </fieldset>
        </section>

        <section className={styles.phone}>
          <h2>What the phone finds out</h2>
          <Display watts={seen.watts} flash={seen.flash}>
            {seen.on.length === 0
              ? 'Nothing big is on'
              : `${seen.on.length} big thing${seen.on.length > 1 ? 's' : ''} on`}
          </Display>
          <ul className={styles.log} aria-live="polite">
            {seen.on.map((open) => {
              const one = whichIsOn(open.watts, known);
              return (
                <li key={open.start} data-on>
                  <b>{one ? one.name : 'Something new'}</b> is on, {inWatts(open.watts)} watts
                </li>
              );
            })}
            {runs.slice(0, 4).map((run) => (
              <li key={run.start}>
                {whichIsOn(run.watts, known)?.name ?? whichOne(run, known)?.name ?? 'Something'} was
                on for {duration((run.end - run.start) / 1000)}
              </li>
            ))}
            {seen.on.length + runs.length === 0 && (
              <li className="soft">It needs a few blinks to notice a change.</li>
            )}
          </ul>
          {stranger && (
            <div className={styles.ask}>
              <h3>What came on with {inWatts(stranger.watts)} watts?</h3>
              <NameIt ideas={ideas} onName={name} />
            </div>
          )}
        </section>
      </div>
      <p className={styles.next}>
        <a className="button" href="#/example">
          See a home after 17 days
        </a>
        <a className="button" href="#/setup" data-plain>
          Set up this phone
        </a>
      </p>
      <p className="soft">
        This meter blinks 10,000 times for a unit, so you do not have to wait. Many real ones blink
        1,600 or 3,200 times.
      </p>
    </main>
  );
}

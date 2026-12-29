import { Display } from '../../parts/Display.tsx';
import { useStore } from '../../store.ts';
import styles from './Start.module.css';
import { useSample } from './useSample.ts';

const NEEDS = [
  [
    'A meter with a small light',
    'It says something like 3200 imp/kWh next to the light. Nearly every digital meter has one.',
  ],
  [
    'An old phone with a camera',
    'A cracked screen is fine. Android phones can also keep a diary of power cuts.',
  ],
  ['A charger near the meter', 'The camera runs all day, so the phone has to stay plugged in.'],
] as const;

export function Start() {
  const saved = useStore((state) => state.settings !== null);
  const sample = useSample();
  return (
    <main className="page">
      <div className={styles.hero}>
        <div>
          <h1>Your old phone can read your electricity meter.</h1>
          <p className={styles.lead}>
            The light on the meter blinks faster when you use more. Put an old phone in front of it,
            and it tells you what is eating the bill.
          </p>
          <p className={styles.actions}>
            {saved && (
              <a className="button" href="#/home">
                Open my home
              </a>
            )}
            <a className="button" href="#/setup" data-plain={saved || undefined}>
              {saved ? 'Set up again' : 'Set up this phone'}
            </a>
            <a className="button" href="#/try" data-plain>
              Try it without a meter
            </a>
          </p>
        </div>
        <figure className={styles.meter}>
          <Display watts={sample.watts} flash={sample.flash} label="An example home">
            {sample.text}
          </Display>
          <figcaption className={styles.plate}>
            <span>3200 imp/kWh</span>
            <span>1 blink = a tiny bit of your bill</span>
          </figcaption>
        </figure>
      </div>

      <section className={styles.tells}>
        <h2>What it tells you</h2>
        <ul>
          <li>
            <b>What eats the bill.</b> A kettle, a water pump and an air conditioner each make their
            own jump. Name each one once.
          </li>
          <li>
            <b>Before you pass 200 units.</b> In many places every unit gets dearer above a limit.
            You hear about it days earlier, while you can still change something.
          </li>
          <li>
            <b>“The water pump is still on.”</b> The old phone beeps, and can tell your own phone.
          </li>
          <li>
            <b>When the power was gone.</b> A diary with dates and times, ready to send to the
            company.
          </li>
        </ul>
      </section>

      <section className={styles.needs}>
        <h2>What you need</h2>
        <dl>
          {NEEDS.map(([what, why]) => (
            <div key={what}>
              <dt>{what}</dt>
              <dd>{why}</dd>
            </div>
          ))}
        </dl>
      </section>

      <footer className={styles.footer}>
        <p>
          Free, without an account. The camera pictures never leave the phone, and nothing is
          connected to the meter.
        </p>
        <p>
          <a href="https://github.com/zohad1/old-phone-new-job">How it works, and the code</a>
        </p>
      </footer>
    </main>
  );
}

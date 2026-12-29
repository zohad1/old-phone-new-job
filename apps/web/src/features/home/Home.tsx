import { cost, suggest, whichIsOn } from '@old-phone/meter';
import { useEffect, useState } from 'react';
import { clock, whole } from '../../lib/format.ts';
import { Display } from '../../parts/Display.tsx';
import { Eaters, type Row } from '../../parts/Eaters.tsx';
import { MonthTape } from '../../parts/MonthTape.tsx';
import { NameIt } from '../../parts/NameIt.tsx';
import { currentMonth, dismiss, nameOpen, stopWatching, useStore } from '../../store.ts';
import { Cuts } from './Cuts.tsx';
import { Days } from './Days.tsx';
import styles from './Home.module.css';
import { Night } from './Night.tsx';
import { TakeAlong } from './TakeAlong.tsx';
import { Unknown } from './Unknown.tsx';
import { useCamera } from './useCamera.ts';

/** The page needs a new "now" from time to time, also when the light does not blink. */
function useMinute() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

export function Home() {
  const now = useMinute();
  const { settings, demo, live, appliances, slots, notices } = useStore();
  const { video, start, error } = useCamera();
  const [night, setNight] = useState(false);
  const view = currentMonth(Math.max(now, Date.now()));

  if (!settings || !view) {
    return (
      <main className="page">
        <h1 className={styles.title}>Nothing to see yet</h1>
        <p className={styles.actions}>
          <a className="button" href="#/setup">
            Set up this phone
          </a>
        </p>
      </main>
    );
  }

  const { bill, currency } = settings;
  const money = (units: number) =>
    bill.price > 0
      ? `${currency} ${whole(units * (cost(bill, view.forecast.atEnd) / Math.max(1, view.forecast.atEnd)))}`
      : null;
  const rows: Row[] = view.eaters.map((one) => ({
    name: one.appliance.name,
    units: one.units,
    seconds: one.seconds,
    cost: money(one.units),
  }));
  if (view.small > 0.05) {
    rows.push({
      name: 'Everything small',
      units: view.small,
      seconds: null,
      cost: money(view.small),
    });
  }

  const names = (live?.on ?? []).map(
    (open) => whichIsOn(open.watts, appliances)?.name ?? 'something new',
  );
  const stranger = live?.on.find((open) => !whichIsOn(open.watts, appliances));
  const lost = live && !live.cut && Date.now() - (live.flash ?? live.since) > 180_000;

  return (
    <main className="page">
      {night && live && <Night live={live} onClose={() => setNight(false)} />}
      <header className={styles.top}>
        <a href="#/">Old Phone, New Job</a>
        {demo ? <a href="#/">Leave the example</a> : <a href="#/settings">Settings</a>}
      </header>
      {demo && (
        <p className={styles.demo}>
          This home does not exist. Its 17 days were made up, and then watched by the same code that
          would watch your meter.
        </p>
      )}

      <ul className={styles.notices} aria-live="assertive">
        {notices.map((notice) => (
          <li key={notice.key}>
            <span>
              {notice.text} <small>{clock(notice.at)}</small>
            </span>
            <button type="button" className="quiet" onClick={() => dismiss(notice.key)}>
              Done
            </button>
          </li>
        ))}
      </ul>

      <h1 className={styles.hidden}>Your electricity</h1>
      <div className={styles.first}>
        <section aria-label="This month">
          <MonthTape
            used={view.used}
            atEnd={view.forecast.atEnd}
            limit={bill.limit}
            passedAt={view.forecast.passedAt}
            end={bill.start + bill.days * 86_400_000}
            price={money(view.forecast.atEnd)}
          />
          {view.forecast.passedAt !== null && (view.forecast.perDayAllowed ?? 0) > 0 && (
            <p className={styles.hint}>
              You use {view.forecast.perDay.toFixed(1)} units a day. With{' '}
              {view.forecast.perDayAllowed?.toFixed(1)} you would stay below.
            </p>
          )}
        </section>

        {!demo && (
          <section className={styles.now} aria-label="Now">
            <Display
              watts={live?.watts ?? null}
              flash={live?.flash ?? null}
              label={live ? 'Now' : 'Not watching'}
            >
              {live?.cut
                ? `Power is out since ${clock(live.cut.start)}`
                : names.length > 0
                  ? `On: ${names.join(', ')}`
                  : live
                    ? 'Nothing big is on'
                    : 'The camera is off'}
            </Display>
            <video ref={video} className={styles.video} muted playsInline />
            {lost && (
              <p className={styles.lost} role="alert">
                No blink for three minutes. Has the phone moved?{' '}
                <a href="#/setup">Show it the light again</a>
              </p>
            )}
            {error && (
              <p className={styles.lost} role="alert">
                {error}
              </p>
            )}
            <p className={styles.actions}>
              {live ? (
                <>
                  <button type="button" className="button" onClick={() => setNight(true)}>
                    Dark screen
                  </button>
                  <button type="button" className="button" data-plain onClick={stopWatching}>
                    Stop
                  </button>
                </>
              ) : (
                <button type="button" className="button" onClick={() => void start()}>
                  Watch the meter
                </button>
              )}
            </p>
            {stranger && (
              <div className={styles.ask}>
                <h2>What just came on?</h2>
                <NameIt
                  ideas={suggest([{ ...stranger, end: Math.max(Date.now(), stranger.start + 1) }])}
                  onName={(name) => nameOpen(name, stranger)}
                />
              </div>
            )}
          </section>
        )}
      </div>

      <section className={styles.part}>
        <h2>What eats the bill</h2>
        {rows.length > 0 ? (
          <Eaters rows={rows} />
        ) : (
          <p className="soft">Come back tomorrow. It needs to see things go on and off.</p>
        )}
      </section>
      {view.unknown.length > 0 && <Unknown groups={view.unknown} />}
      <Days slots={slots} flashesPerUnit={settings.flashesPerUnit} />
      <Cuts cuts={view.cuts} now={Date.now()} />
      <TakeAlong view={view} settings={settings} slots={slots} />
    </main>
  );
}

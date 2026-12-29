import { patience } from '@old-phone/meter';
import { useState } from 'react';
import { renderSVG } from 'uqr';
import { duration, watts } from '../../lib/format.ts';
import { channelAddress, newChannel, send } from '../../lib/notify.ts';
import { changeSettings, dropAppliance, eraseAll, putAppliance, useStore } from '../../store.ts';
import home from '../home/Home.module.css';
import { BillForm } from '../setup/BillForm.tsx';
import styles from './Settings.module.css';

export function Settings() {
  const { settings, appliances, slots, runs, cuts } = useStore();
  const [test, setTest] = useState('');
  const [sure, setSure] = useState(false);

  if (!settings) {
    return (
      <main className="page">
        <h1 className={home.title}>Nothing is set up yet</h1>
        <p className={home.actions}>
          <a className="button" href="#/setup">
            Set up this phone
          </a>
        </p>
      </main>
    );
  }

  const save = () => {
    const text = JSON.stringify({
      settings: { ...settings, channel: '' },
      appliances,
      slots,
      runs,
      cuts,
    });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    link.download = 'electricity.json';
    link.click();
    URL.revokeObjectURL(link.href);
  };
  const { channel } = settings;

  return (
    <main className="page">
      <header className={home.top}>
        <a href="#/home">Back to my home</a>
      </header>
      <h1 className={styles.title}>Settings</h1>

      <section className={home.part}>
        <h2>Your bill</h2>
        <div className={styles.stack}>
          <p>
            When a new bill comes, change the date and both numbers. Reading the meter again also
            corrects what the phone has missed.
          </p>
          <BillForm
            bill={settings.bill}
            currency={settings.currency}
            onChange={(bill, currency) => changeSettings({ ...settings, bill, currency })}
          />
        </div>
      </section>

      <section className={home.part}>
        <h2>Appliances</h2>
        {appliances.length === 0 ? (
          <p className="soft">None has a name yet.</p>
        ) : (
          <ul className={styles.appliances}>
            {appliances.map((one) => (
              <li key={one.id}>
                <div>
                  <b>{one.name}</b>
                  <p className="soft">
                    {watts(one.watts)} watts, usually {duration(one.seconds)}
                  </p>
                </div>
                <label>
                  Warn after (minutes)
                  <input
                    type="number"
                    min={1}
                    inputMode="numeric"
                    placeholder={String(patience({ ...one, alarm: undefined }))}
                    defaultValue={one.alarm}
                    onChange={(event) => {
                      const alarm = Math.round(Number(event.target.value));
                      putAppliance({ ...one, alarm: alarm > 0 ? alarm : undefined });
                    }}
                  />
                </label>
                <button type="button" className="quiet" onClick={() => dropAppliance(one.id)}>
                  Forget {one.name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={home.part}>
        <h2>Warnings on your own phone</h2>
        <div className={styles.stack}>
          <p>
            The old phone always beeps. It can also send its warnings to your own phone with{' '}
            <a href="https://ntfy.sh">ntfy</a>, a free app without an account. Only the text of the
            warning is sent. Whoever knows the name of your channel can read it, so keep it to
            yourself.
          </p>
          {channel ? (
            <>
              <img
                className={styles.code}
                src={`data:image/svg+xml,${encodeURIComponent(renderSVG(channelAddress(channel), { border: 2 }))}`}
                alt="QR code with the address of your channel"
              />
              <p>
                In the ntfy app, subscribe to <b className={styles.channel}>{channel}</b>
              </p>
              <p className={home.actions}>
                <button
                  type="button"
                  className="button"
                  onClick={async () => {
                    const arrived = await send(
                      channel,
                      'This is a test from your old phone.',
                      false,
                    );
                    setTest(arrived ? 'Sent.' : 'It could not be sent. Is the old phone online?');
                  }}
                >
                  Send a test
                </button>
                <button
                  type="button"
                  className="button"
                  data-plain
                  onClick={() => changeSettings({ ...settings, channel: '' })}
                >
                  Switch off
                </button>
              </p>
              <p aria-live="polite">{test}</p>
            </>
          ) : (
            <p>
              <button
                type="button"
                className="button"
                onClick={() => changeSettings({ ...settings, channel: newChannel() })}
              >
                Switch on
              </button>
            </p>
          )}
        </div>
      </section>

      <section className={home.part}>
        <h2>Your data</h2>
        <div className={styles.stack}>
          <p>Everything is on this phone and nowhere else.</p>
          <p className={home.actions}>
            <button type="button" className="button" data-plain onClick={save}>
              Save a copy
            </button>
            <a className="button" data-plain href="#/setup">
              Show it the light again
            </a>
          </p>
          {sure ? (
            <div className={styles.stack} role="alert">
              <p>
                <b>Erase all days, names and settings? This cannot be undone.</b>
              </p>
              <p className={home.actions}>
                <button
                  type="button"
                  className="button"
                  onClick={async () => {
                    await eraseAll();
                    location.hash = '#/';
                  }}
                >
                  Erase everything
                </button>
                <button type="button" className="button" data-plain onClick={() => setSure(false)}>
                  Keep it
                </button>
              </p>
            </div>
          ) : (
            <p>
              <button type="button" className="quiet" onClick={() => setSure(true)}>
                Erase everything
              </button>
            </p>
          )}
        </div>
      </section>
    </main>
  );
}

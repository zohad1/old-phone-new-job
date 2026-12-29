import { type MouseEvent, useEffect, useRef, useState } from 'react';
import { close, hold, NoCamera, openCamera } from '../../lib/camera.ts';
import { newSettings } from '../../lib/defaults.ts';
import { watts as inWatts } from '../../lib/format.ts';
import { SPOT_SIZE, type Spot } from '../../lib/frames.ts';
import { canSeeCuts } from '../../lib/phone.ts';
import { changeSettings, useStore } from '../../store.ts';
import { BillForm } from './BillForm.tsx';
import styles from './Setup.module.css';
import { useLight, wattsNow } from './useLight.ts';

const COMMON = [800, 1000, 1600, 3200, 6400, 10_000];

export function Setup() {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const saved = useStore((state) => state.settings);
  const [draft, setDraft] = useState(() => saved ?? newSettings(Date.now()));
  const [on, setOn] = useState(false);
  const [error, setError] = useState('');
  const [spot, setSpot] = useState<Spot | null>(null);
  const light = useLight(video, on, spot);
  const now = wattsNow(light, draft.flashesPerUnit);

  useEffect(
    () => () => {
      if (stream.current) close(stream.current);
    },
    [],
  );

  useEffect(() => {
    if (!light.found) return;
    setSpot(light.found);
  }, [light.found]);

  const start = async () => {
    if (!video.current) return;
    setError('');
    try {
      stream.current = await openCamera(video.current);
      setOn(true);
      // The camera needs a moment to set its brightness before it is held.
      setTimeout(() => stream.current && void hold(stream.current), 2500);
    } catch (problem) {
      setError(problem instanceof NoCamera ? problem.message : 'The camera did not start.');
    }
  };

  const point = (event: MouseEvent<HTMLButtonElement>) => {
    // A key press has no place in the picture.
    if (event.detail === 0) return;
    const box = event.currentTarget.getBoundingClientRect();
    setSpot({
      x: (event.clientX - box.left) / box.width,
      y: (event.clientY - box.top) / box.height,
    });
  };

  const finish = () => {
    if (!spot) return;
    if (stream.current) close(stream.current);
    changeSettings({ ...draft, spot });
    location.hash = '#/home';
  };

  return (
    <main className="page">
      <p>
        <a href="#/">Old Phone, New Job</a>
      </p>
      <h1 className={styles.title}>Set up this phone</h1>

      <section className={styles.step}>
        <h2>Show it the light</h2>
        <div className={styles.body}>
          <p>
            Lean the phone against something so that it cannot move, about a hand away from the
            meter. The light has to be in the picture.
          </p>
          <div className={styles.camera} data-on={on || undefined}>
            <video ref={video} muted playsInline />
            {on && (
              <button
                type="button"
                className={styles.point}
                aria-label="Camera picture. Tap the light in it"
                onClick={point}
              >
                {spot && (
                  <span
                    key={light.count}
                    className={styles.ring}
                    style={{
                      left: `${spot.x * 100}%`,
                      top: `${spot.y * 100}%`,
                      width: `${SPOT_SIZE * 160}%`,
                    }}
                  />
                )}
              </button>
            )}
            {!on && (
              <button type="button" className="button" onClick={() => void start()}>
                Start the camera
              </button>
            )}
          </div>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          {on && (
            <div className={styles.status} aria-live="polite">
              {!spot && <p>Looking for something that blinks. You can also tap the light.</p>}
              {spot && light.count < 3 && <p>Watching this spot. Wait for a few blinks.</p>}
              {spot && light.count >= 3 && (
                <p>
                  <b>{light.count} blinks counted.</b> Compare it with the light. If it counts
                  wrong, tap the light again or move closer.
                </p>
              )}
              {spot && (
                <button type="button" className="quiet" onClick={() => setSpot(null)}>
                  Look for the light again
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      <section className={styles.step}>
        <h2>How many blinks are a unit?</h2>
        <div className={styles.body}>
          <p id="blinks">It is printed on the meter: a number and “imp/kWh”.</p>
          <fieldset className={styles.numbers} aria-describedby="blinks">
            <legend className={styles.hidden}>Blinks for one unit</legend>
            {COMMON.map((number) => (
              <label key={number}>
                <input
                  type="radio"
                  name="blinks"
                  checked={draft.flashesPerUnit === number}
                  onChange={() => setDraft({ ...draft, flashesPerUnit: number })}
                />
                <span>{number}</span>
              </label>
            ))}
          </fieldset>
          <label className={styles.other}>
            Another number
            <input
              type="number"
              inputMode="numeric"
              min={100}
              max={50_000}
              onChange={(event) => {
                const number = Math.round(Number(event.target.value));
                if (number >= 100 && number <= 50_000) {
                  setDraft({ ...draft, flashesPerUnit: number });
                }
              }}
            />
          </label>
          {now !== null && (
            <p className={styles.check} data-testid="now">
              So your home uses about <b>{inWatts(now)} watts</b> now. To check, switch on a kettle:
              it should go up by about 2,000.
            </p>
          )}
        </div>
      </section>

      <section className={styles.step}>
        <h2>Your bill</h2>
        <div className={styles.body}>
          <BillForm
            bill={draft.bill}
            currency={draft.currency}
            onChange={(bill, currency) => setDraft({ ...draft, bill, currency })}
          />
        </div>
      </section>

      <div className={styles.finish}>
        <button type="button" className="button" disabled={!spot} onClick={finish}>
          Start watching
        </button>
        {!spot && <p>First show it the light.</p>}
        {!canSeeCuts() && (
          <p className="soft">
            This browser cannot tell when the charger stops, so there will be no diary of power
            cuts. Chrome on Android can.
          </p>
        )}
      </div>
    </main>
  );
}

import { type Cut, sum } from '@old-phone/meter';
import { useState } from 'react';
import { clock, duration, shortDate } from '../../lib/format.ts';
import { canSeeCuts } from '../../lib/phone.ts';
import home from './Home.module.css';

const line = (cut: Cut) =>
  cut.end === null
    ? `${shortDate(cut.start)}, since ${clock(cut.start)}`
    : `${shortDate(cut.start)}, ${clock(cut.start)} to ${clock(cut.end)}, ${duration((cut.end - cut.start) / 1000)}`;

/** The diary of power cuts, as text that can go straight into a complaint. */
export function Cuts({ cuts, now }: { cuts: readonly Cut[]; now: number }) {
  const [copied, setCopied] = useState(false);
  const hours = duration(sum(cuts.map((cut) => ((cut.end ?? now) - cut.start) / 1000)));
  const copy = async () => {
    const text = [
      `Power cuts since the last bill: ${cuts.length}, ${hours} in total`,
      ...cuts.map(line),
    ];
    await navigator.clipboard.writeText(text.join('\n'));
    setCopied(true);
  };
  return (
    <section className={home.part}>
      <h2>Power cuts</h2>
      <div>
        {cuts.length === 0 ? (
          <p className="soft">
            {canSeeCuts()
              ? 'None since the last bill. The phone writes one down when its charger stops and the meter goes dark.'
              : 'This browser cannot tell when the charger stops. Chrome on Android can.'}
          </p>
        ) : (
          <>
            <p>
              <b>
                {cuts.length} since the last bill, {hours} in total
              </b>
            </p>
            <ul>
              {cuts.map((cut) => (
                <li key={cut.start}>{line(cut)}</li>
              ))}
            </ul>
            <button type="button" className="quiet" onClick={() => void copy()}>
              {copied ? 'Copied' : 'Copy the list'}
            </button>
          </>
        )}
      </div>
    </section>
  );
}

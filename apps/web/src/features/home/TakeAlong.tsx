import { cost, type Month, type Slot } from '@old-phone/meter';
import { useState } from 'react';
import { renderSVG } from 'uqr';
import type { Settings } from '../../lib/diary.ts';
import { pack, report } from '../../lib/report.ts';
import home from './Home.module.css';
import styles from './TakeAlong.module.css';

interface Props {
  view: Month;
  settings: Settings;
  slots: Slot[];
}

/** The whole month on a QR code. The other phone needs no app, and nothing goes to a server. */
export function TakeAlong({ view, settings, slots }: Props) {
  const [address, setAddress] = useState<string | null>(null);
  const show = async () => {
    const price = settings.bill.price > 0 ? cost(settings.bill, view.forecast.atEnd) : 0;
    const packed = await pack(report(view, settings, { slots }, price, Date.now()));
    setAddress(`${location.origin}/#/r/${packed}`);
  };
  return (
    <section className={home.part}>
      <h2>Take it along</h2>
      <div className={styles.take}>
        <p>Scan a code with your own phone, and this month opens there. No account is needed.</p>
        {address ? (
          <>
            <img
              src={`data:image/svg+xml,${encodeURIComponent(renderSVG(address, { ecc: 'L', border: 2 }))}`}
              alt="QR code with this month"
            />
            <a href={address}>Open it here</a>
          </>
        ) : (
          <button type="button" className="button" onClick={() => void show()}>
            Show the code
          </button>
        )}
      </div>
    </section>
  );
}

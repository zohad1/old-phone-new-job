import { useEffect, useRef } from 'react';
import { watts } from '../../lib/format.ts';
import type { Live } from '../../store.ts';
import styles from './Night.module.css';

/** A black page, so that the screen stays cool and dark all day. The number moves around on it. */
export function Night({ live, onClose }: { live: Live; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  const minute = Math.floor(Date.now() / 60_000);
  return (
    <dialog ref={dialog} className={styles.night} aria-label="Dark screen" onClose={onClose}>
      <button type="button" onClick={onClose}>
        <span style={{ transform: `translate(${(minute * 37) % 50}vw, ${(minute * 23) % 60}vh)` }}>
          {live.cut ? 'Power is out' : live.watts === null ? '…' : `${watts(live.watts)} W`}
          <small>Tap to go back</small>
        </span>
      </button>
    </dialog>
  );
}

interface Battery extends EventTarget {
  charging: boolean;
}

/** Keeps the screen on, because a sleeping phone has no camera. Returns a way to stop. */
export function stayAwake(): () => void {
  let lock: WakeLockSentinel | null = null;
  let done = false;
  const ask = async () => {
    if (done || document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
    lock = await navigator.wakeLock.request('screen').catch(() => null);
    if (done) await lock?.release();
  };
  void ask();
  document.addEventListener('visibilitychange', ask);
  return () => {
    done = true;
    document.removeEventListener('visibilitychange', ask);
    void lock?.release();
  };
}

/** Tells when the charger gets or loses its power. Safari and Firefox cannot do that. */
export function watchCharger(callback: (on: boolean) => void): () => void {
  let battery: Battery | null = null;
  let stopped = false;
  const changed = () => callback(battery?.charging ?? true);
  const ask = (navigator as { getBattery?: () => Promise<Battery> }).getBattery;
  void ask?.call(navigator).then(
    (found) => {
      if (stopped) return;
      battery = found;
      battery.addEventListener('chargingchange', changed);
    },
    () => undefined,
  );
  return () => {
    stopped = true;
    battery?.removeEventListener('chargingchange', changed);
  };
}

export const canSeeCuts = () => 'getBattery' in navigator;

/** Three short tones. */
export function beep() {
  try {
    const audio = new AudioContext();
    for (const start of [0, 0.35, 0.7]) {
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.frequency.value = 880;
      volume.gain.setValueAtTime(0.25, audio.currentTime + start);
      volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + start + 0.25);
      tone.connect(volume).connect(audio.destination);
      tone.start(audio.currentTime + start);
      tone.stop(audio.currentTime + start + 0.26);
    }
    setTimeout(() => void audio.close(), 1500);
  } catch {
    // A phone without sound still shows the warning.
  }
}

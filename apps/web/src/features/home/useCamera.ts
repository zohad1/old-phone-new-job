import { useCallback, useEffect, useRef, useState } from 'react';
import { close, hold, NoCamera, openCamera } from '../../lib/camera.ts';
import { startWatching, stopWatching } from '../../store.ts';

/** The camera on the home page. It stops together with the page, because it needs the video there. */
export function useCamera() {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState('');

  const start = useCallback(async () => {
    const element = video.current;
    if (!element) return;
    setError('');
    try {
      const stream = await openCamera(element);
      if (!element.isConnected) {
        close(stream);
        return;
      }
      const timer = setTimeout(() => void hold(stream), 2500);
      const [track] = stream.getVideoTracks();
      track?.addEventListener('ended', () => {
        setError('The camera was switched off by the phone. Start it again.');
        stopWatching();
      });
      startWatching(element, () => {
        clearTimeout(timer);
        close(stream);
      });
    } catch (problem) {
      setError(problem instanceof NoCamera ? problem.message : 'The camera did not start.');
    }
  }, []);

  useEffect(() => {
    // After the setup, and after a restart of the phone, it begins without being asked again.
    void navigator.permissions
      ?.query({ name: 'camera' as PermissionName })
      .then((permission) => (permission.state === 'granted' ? start() : undefined))
      .catch(() => undefined);
    return () => stopWatching();
  }, [start]);

  return { video, start, error };
}

/** Not in the types of TypeScript yet, and not in every phone. */
interface Exposure {
  exposureMode?: string[];
  focusMode?: string[];
}

export class NoCamera extends Error {}

function explain(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError')
    return 'The camera is blocked. Allow it for this page in the settings of your browser, then try again.';
  if (name === 'NotFoundError') return 'This device has no camera.';
  if (name === 'NotReadableError')
    return 'Another app is using the camera. Close it and try again.';
  return 'The camera did not start.';
}

/** Opens the camera on the back. The video element has to be on the page to give pictures. */
export async function openCamera(video: HTMLVideoElement): Promise<MediaStream> {
  if (!navigator.mediaDevices) throw new NoCamera('This page needs https to use the camera.');
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: 'environment',
        width: { ideal: 1280 },
        height: { ideal: 720 },
        frameRate: { ideal: 30 },
      },
    });
    video.srcObject = stream;
    await video.play();
    return stream;
  } catch (error) {
    throw new NoCamera(explain(error));
  }
}

/** Stops the camera from adjusting itself to every flash, on phones that allow it. */
export async function hold(stream: MediaStream) {
  const [track] = stream.getVideoTracks();
  const can = track?.getCapabilities?.() as Exposure | undefined;
  const steady: Record<string, string> = {};
  if (can?.exposureMode?.includes('manual')) steady.exposureMode = 'manual';
  if (can?.focusMode?.includes('manual')) steady.focusMode = 'manual';
  if (track && Object.keys(steady).length > 0) {
    await track
      .applyConstraints({ advanced: [steady as MediaTrackConstraintSet] })
      .catch(() => undefined);
  }
}

export const close = (stream: MediaStream) => {
  for (const track of stream.getTracks()) track.stop();
};

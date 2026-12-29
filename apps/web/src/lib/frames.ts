/** Something that shows a meter: the camera, or the pretend meter on the "try" page. */
export type Picture = HTMLVideoElement | HTMLCanvasElement;

/** Where the light is, as parts of the width and height. */
export interface Spot {
  x: number;
  y: number;
}

export const COLUMNS = 40;
export const ROWS = 30;
const CELL = 8;
/** Side of the square around the light, as a part of the picture's width. */
export const SPOT_SIZE = 0.05;
const SIDE = 16;

function context(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('This browser cannot read pictures.');
  return context;
}

const size = (picture: Picture) =>
  picture instanceof HTMLVideoElement
    ? { width: picture.videoWidth, height: picture.videoHeight }
    : { width: picture.width, height: picture.height };

/** Red lights are dim in a grey picture, so the strongest of the three colours counts. */
const bright = (data: Uint8ClampedArray, i: number) =>
  Math.max(data[i] as number, data[i + 1] as number, data[i + 2] as number);

/** Brightness of a coarse grid over the whole picture, to look for the light. */
export function gridReader() {
  const small = context(COLUMNS * CELL, ROWS * CELL);
  const cells = new Uint8Array(COLUMNS * ROWS);
  return (picture: Picture) => {
    small.drawImage(picture, 0, 0, COLUMNS * CELL, ROWS * CELL);
    const { data } = small.getImageData(0, 0, COLUMNS * CELL, ROWS * CELL);
    cells.fill(0);
    for (let y = 0; y < ROWS * CELL; y++) {
      for (let x = 0; x < COLUMNS * CELL; x++) {
        const cell = Math.floor(y / CELL) * COLUMNS + Math.floor(x / CELL);
        cells[cell] = Math.max(cells[cell] as number, bright(data, (y * COLUMNS * CELL + x) * 4));
      }
    }
    return cells;
  };
}

export const cellSpot = (cell: number): Spot => ({
  x: ((cell % COLUMNS) + 0.5) / COLUMNS,
  y: (Math.floor(cell / COLUMNS) + 0.5) / ROWS,
});

/** Brightness of the light: the brightest quarter of a small square around it. */
export function spotReader() {
  const small = context(SIDE, SIDE);
  return (picture: Picture, spot: Spot) => {
    const { width, height } = size(picture);
    const side = width * SPOT_SIZE;
    const left = spot.x * width - side / 2;
    const top = spot.y * height - side / 2;
    small.clearRect(0, 0, SIDE, SIDE);
    small.drawImage(picture, left, top, side, side, 0, 0, SIDE, SIDE);
    const { data } = small.getImageData(0, 0, SIDE, SIDE);
    const lights = Array.from({ length: SIDE * SIDE }, (_, i) => bright(data, i * 4));
    lights.sort((a, b) => b - a);
    const quarter = lights.slice(0, (SIDE * SIDE) / 4);
    return quarter.reduce((all, light) => all + light, 0) / quarter.length;
  };
}

/** Calls back for every new picture, with the moment when it was taken. Returns a way to stop. */
export function eachPicture(picture: Picture, callback: (at: number) => void): () => void {
  let stopped = false;
  if (picture instanceof HTMLVideoElement && 'requestVideoFrameCallback' in picture) {
    let handle = 0;
    const next = (now: number, frame: VideoFrameCallbackMetadata) => {
      if (stopped) return;
      callback(performance.timeOrigin + (frame.captureTime ?? now));
      handle = picture.requestVideoFrameCallback(next);
    };
    handle = picture.requestVideoFrameCallback(next);
    return () => {
      stopped = true;
      picture.cancelVideoFrameCallback(handle);
    };
  }
  const tick = (now: number) => {
    if (stopped) return;
    callback(performance.timeOrigin + now);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return () => {
    stopped = true;
  };
}

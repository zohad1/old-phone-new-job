/** A meter that does not exist, drawn on a canvas, so that the same code can watch it. */
export const PER_UNIT = 3200;
/** Fridge, fans and lights. */
export const BASE = 300;
const LIT = 60;

export interface Pretend {
  watts: number;
}

/** Where the light is on the drawing, as parts of its width and height. */
export const LIGHT = { x: 0.2, y: 0.78 };

/** On a slow device the meter runs slower. If it kept its speed, blinks would fall between pictures. */
const LONGEST = 50;

/** Draws the meter again and again. `seen` gets the time on its own clock. Returns a way to stop. */
export function drawMeter(
  canvas: HTMLCanvasElement,
  state: Pretend,
  seen: (at: number) => void,
): () => void {
  const pen = canvas.getContext('2d');
  if (!pen) return () => undefined;
  const { width, height } = canvas;
  let last = performance.now();
  let clock = Date.now();
  // The first blink comes soon, so that nobody has to wait for the first number.
  let charge = 0.9;
  let litUntil = 0;
  let turned = 0;
  let handle = 0;

  const draw = (now: number) => {
    const passed = Math.min(LONGEST, now - last);
    last = now;
    clock += passed;
    charge += (state.watts * passed * PER_UNIT) / 3.6e9;
    turned += (state.watts * passed) / 3.6e9;
    if (charge >= 1) {
      charge %= 1;
      litUntil = clock + LIT;
    }
    pen.fillStyle = '#c9cdc6';
    pen.fillRect(0, 0, width, height);
    pen.fillStyle = '#eef0ec';
    pen.beginPath();
    pen.roundRect(width * 0.05, height * 0.06, width * 0.9, height * 0.88, 18);
    pen.fill();
    pen.fillStyle = '#a9b99a';
    pen.fillRect(width * 0.14, height * 0.17, width * 0.72, height * 0.32);
    pen.fillStyle = '#1c211a';
    pen.textAlign = 'right';
    pen.font = `600 ${height * 0.23}px "Barlow Condensed", sans-serif`;
    pen.fillText((41_284 + turned).toFixed(1), width * 0.83, height * 0.415);
    pen.textAlign = 'left';
    pen.font = `600 ${height * 0.075}px "Barlow Condensed", sans-serif`;
    pen.fillText('kWh', width * 0.16, height * 0.25);
    pen.fillText(`${PER_UNIT} imp/kWh`, width * 0.28, height * 0.805);
    pen.fillStyle = clock < litUntil ? '#ff2a12' : '#5a120a';
    pen.beginPath();
    pen.arc(width * LIGHT.x, height * LIGHT.y, width * 0.02, 0, 7);
    pen.fill();
    seen(clock);
    handle = requestAnimationFrame(draw);
  };
  handle = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(handle);
}

/** A meter that does not exist, drawn on a canvas, so that the same code can watch it. */
export const PER_UNIT = 10_000;
/** Fridge, fans and lights. */
export const BASE = 300;
const LIT = 60;

export interface Pretend {
  watts: number;
}

/** Where the light is on the drawing, as parts of its width and height. */
export const LIGHT = { x: 0.2, y: 0.78 };

export function drawMeter(canvas: HTMLCanvasElement, state: Pretend): () => void {
  const pen = canvas.getContext('2d');
  if (!pen) return () => undefined;
  const { width, height } = canvas;
  let last = performance.now();
  let charge = 0;
  let litUntil = 0;
  let turned = 0;
  let handle = 0;

  const draw = (now: number) => {
    // A browser that was busy or hidden must not catch up with a burst of light.
    const passed = Math.min(200, now - last);
    last = now;
    charge += (state.watts * passed * PER_UNIT) / 3.6e9;
    turned += (state.watts * passed) / 3.6e9;
    if (charge >= 1) {
      charge %= 1;
      litUntil = now + LIT;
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
    pen.fillText('10000 imp/kWh', width * 0.28, height * 0.805);
    pen.fillStyle = now < litUntil ? '#ff2a12' : '#5a120a';
    pen.beginPath();
    pen.arc(width * LIGHT.x, height * LIGHT.y, width * 0.02, 0, 7);
    pen.fill();
    handle = requestAnimationFrame(draw);
  };
  handle = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(handle);
}

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const WIDTH = 320;
const HEIGHT = 240;
const FPS = 30;
/** Where the light is in the film, as parts of its width and height. */
export const LIGHT = { x: 0.61, y: 0.44 };

/**
 * A film of a meter for the fake camera of Chrome: grey plastic, a dark display, some noise, and a
 * light that blinks twice a second. At 3,200 blinks for a unit that is 2,250 watts.
 */
export function writeFilm(path: string) {
  const picture = (lit: boolean, seed: number) => {
    const bytes = Buffer.alloc(WIDTH * HEIGHT * 1.5, 128);
    let noise = seed;
    for (let y = 0; y < HEIGHT; y++) {
      for (let x = 0; x < WIDTH; x++) {
        noise = (noise * 1103515245 + 12345) & 0x7fffffff;
        const display = x > 60 && x < 200 && y > 30 && y < 80;
        const far = Math.hypot(x - LIGHT.x * WIDTH, y - LIGHT.y * HEIGHT);
        const light = far < 4 ? (lit ? 225 : 50) : display ? 105 : 140;
        bytes[y * WIDTH + x] = light + ((noise >> 16) % 7) - 3;
      }
    }
    return bytes;
  };
  const parts: Buffer[] = [
    Buffer.from(`YUV4MPEG2 W${WIDTH} H${HEIGHT} F${FPS}:1 Ip A1:1 C420jpeg\n`),
  ];
  for (let i = 0; i < FPS * 4; i++) parts.push(Buffer.from('FRAME\n'), picture(i % 15 < 2, i + 1));
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, Buffer.concat(parts));
}

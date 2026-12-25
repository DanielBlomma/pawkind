import type { Picture } from "./decode";
import { contour, type Shape } from "./geometry";
import { ratio, solid } from "./pixel";

/** The pixels across the outline at one point of the contour (1.5 px more on each side), from the inside out. */
function across(s: Shape, [px, py, nx, ny]: number[]) {
  const pixels: number[][] = [];
  for (let t = -s.width / 2 - 1.5; t <= s.width / 2 + 1.5; t += 0.25) {
    const [ix, iy] = [Math.floor(px + nx * t), Math.floor(py + ny * t)];
    const last = pixels.at(-1);
    if (!last || last[0] !== ix || last[1] !== iy) pixels.push([ix, iy]);
  }
  return pixels;
}

/** Where the pictures start in the viewport: the mask area (m) and the clip of the app pictures (p). */
type Origin = { mx: number; my: number; px: number; py: number };

/**
 * B-168 K2: at each point of the contour, the pixels that the clean mask fully covers must have a run of 2 adjacent
 * pixels at 3:1 or more in the app (1 when the mask has only 1), by the raw contrast. Edge-smoothed pixels do not
 * count. Returns the worst score, the count of points below 3:1 and their pixels below 3:1 (in the app picture).
 */
export function stroke(on: Picture, off: Picture, mask: Picture, s: Shape, o: Origin) {
  let [worst, failed] = [Infinity, 0];
  const bad: number[][] = [];
  for (const point of contour(s)) {
    const pixels = across(s, point).filter(([x, y]) => solid(mask, x - o.mx, y - o.my));
    if (!pixels.length) continue;
    const values = pixels.map(([x, y]) => ratio(on, off, x - o.px, y - o.py));
    const runs = values.length > 1 ? values.slice(1).map((v, i) => Math.min(v, values[i])) : values;
    const score = Math.max(...runs);
    worst = Math.min(worst, score);
    if (score >= 3) continue;
    failed++;
    bad.push(...pixels.filter((_, i) => values[i] < 3).map(([x, y]) => [x - o.px, y - o.py]));
  }
  return { worst, failed, bad };
}

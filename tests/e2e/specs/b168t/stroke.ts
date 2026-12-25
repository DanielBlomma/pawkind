import type { Picture } from "./decode";
import { contour, covered, type Shape } from "./geometry";
import { ratio, smoothed } from "./pixel";

/** The fully covered pixels across the outline at one point of the contour, from the inner edge to the outer edge. */
function across(s: Shape, [px, py, nx, ny]: number[]) {
  const pixels: number[][] = [];
  for (let t = -s.width / 2; t <= s.width / 2; t += 0.25) {
    const [ix, iy] = [Math.floor(px + nx * t), Math.floor(py + ny * t)];
    const last = pixels.at(-1);
    if ((!last || last[0] !== ix || last[1] !== iy) && covered(s, ix, iy)) pixels.push([ix, iy]);
  }
  return pixels;
}

/**
 * B-168 K2: at each point of the contour, the best run of 2 adjacent pixels of the outline (1 when only 1 is there),
 * scored by the lower raw contrast of the run. Edge-smoothed pixels do not count. Returns the worst point, the longest
 * gap (points in a row below 3:1, in px) and the pixels of the points below 3:1. The picture starts at (left, top).
 */
export function stroke(on: Picture, off: Picture, s: Shape, colour: number[], left: number, top: number) {
  let [worst, gap, run] = [Infinity, 0, 0];
  const bad: number[][] = [];
  for (const point of contour(s)) {
    const pixels = across(s, point).map(([x, y]) => [x - left, y - top]);
    const solid = pixels.filter(([x, y]) => !smoothed(on, off, x, y, colour));
    const values = solid.map(([x, y]) => ratio(on, off, x, y));
    const runs = values.length > 1 ? values.slice(1).map((v, i) => Math.min(v, values[i])) : values;
    const score = runs.length ? Math.max(...runs) : Infinity;
    run = score < 3 ? run + 1 : 0;
    gap = Math.max(gap, run);
    worst = Math.min(worst, score);
    if (score < 3) bad.push(...solid);
  }
  return { worst, gap, bad };
}

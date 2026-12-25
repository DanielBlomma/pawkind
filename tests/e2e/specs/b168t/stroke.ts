import type { Picture } from "./decode";
import { contour, covered, type Shape } from "./geometry";
import { cover, ratio } from "./pixel";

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
 * B-168 K2: the reference outline sorts the pixels across each point of the contour: hidden (the point fails),
 * smoothed (ignored) or solid. Score: the best run of 2 adjacent solid pixels (1 if only 1), by the lower raw contrast;
 * no solid pixel fails. Returns the worst score, the points below 3:1 and their bad pixels. Pictures start at left, top.
 */
export function stroke(on: Picture, ref: Picture, off: Picture, s: Shape, left: number, top: number) {
  let [worst, failed] = [Infinity, 0];
  const bad: number[][] = [];
  for (const point of contour(s)) {
    const pixels = across(s, point).map(([x, y]) => [x - left, y - top]);
    if (!pixels.length) continue;
    const parts = pixels.map(([x, y]) => cover(ref, off, x, y));
    const solid = pixels.filter((_, i) => parts[i] >= 0.95);
    const values = solid.map(([x, y]) => ratio(on, off, x, y));
    const runs = values.length > 1 ? values.slice(1).map((v, i) => Math.min(v, values[i])) : values;
    const score = parts.some((part) => part < 0.05) || !runs.length ? 1 : Math.max(...runs);
    worst = Math.min(worst, score);
    if (score >= 3) continue;
    failed++;
    bad.push(...pixels.filter(([x, y], i) => parts[i] < 0.05 || (parts[i] >= 0.95 && ratio(on, off, x, y) < 3)));
  }
  return { worst, failed, bad };
}

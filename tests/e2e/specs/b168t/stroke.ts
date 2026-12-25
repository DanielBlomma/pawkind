import type { Picture } from "./decode";
import { ratio, run, solid } from "./pixel";

/** Where the pictures start in the window: the mask (mx, my) and the app pictures (px, py). */
export type Origin = { mx: number; my: number; px: number; py: number };

/**
 * B-168 K2: each solid mask pixel is on a cross-section of the stroke: a short run across a line of the outline
 * (max pixels). In the app, each cross-section needs 2 adjacent pixels at 3:1 or more (1 if the run has 1), by the raw
 * contrast. Returns the worst score, the count of failed cross-sections and their pixels below 3:1 (app picture).
 */
export function stroke(on: Picture, off: Picture, mask: Picture, max: number, o: Origin) {
  let [worst, failed] = [Infinity, 0];
  const [bad, seen]: [number[][], Set<string>] = [[], new Set()];
  for (let i = 0; i < mask.width * mask.height; i++) {
    const [x, y] = [i % mask.width, Math.floor(i / mask.width)];
    if (!solid(mask, x, y)) continue;
    const [down, side] = [run(mask, x, y, 0, 1), run(mask, x, y, 1, 0)];
    const cross = down.length <= max ? down : side.length <= max ? side : null;
    const key = `${cross === down}:${cross?.[0]}`;
    if (!cross || seen.has(key)) continue;
    seen.add(key);
    const app = cross.map(([cx, cy]) => [cx + o.mx - o.px, cy + o.my - o.py]);
    const values = app.map(([ax, ay]) => ratio(on, off, ax, ay));
    const score = Math.max(...(values.length > 1 ? values.slice(1).map((v, k) => Math.min(v, values[k])) : values));
    worst = Math.min(worst, score);
    if (score >= 3) continue;
    failed++;
    bad.push(...app.filter((_, k) => values[k] < 3));
  }
  return { worst, failed, bad };
}

import type { Picture } from "./decode";

/** The WCAG relative luminance of the pixel that starts at index i. */
function luminance(data: number[], i: number) {
  const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear(data[i] / 255) + 0.7152 * linear(data[i + 1] / 255) + 0.0722 * linear(data[i + 2] / 255);
}

/** The contrast between the same pixels of the two pictures, from (cx, cy) to the edge, in the direction (dx, dy). */
function ray(on: Picture, off: Picture, cx: number, cy: number, dx: number, dy: number) {
  const values: number[] = [];
  let last = -1;
  for (let t = 0; ; t += 0.5) {
    const [x, y] = [Math.round(cx + dx * t), Math.round(cy + dy * t)];
    if (x < 0 || y < 0 || x >= on.width || y >= on.height) return values;
    const i = (y * on.width + x) * 4;
    if (i === last) continue;
    last = i;
    const [l1, l2] = [luminance(on.data, i), luminance(off.data, i)];
    values.push((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05));
  }
}

/**
 * Rays from the centre of the control cross the outline. On each ray, the value is the best pair of adjacent pixels:
 * the lower contrast of the two, with and without the outline. The result is the worst ray (every 5 degrees).
 */
export function worstRay(on: Picture, off: Picture, cx: number, cy: number) {
  let worst = Infinity;
  for (let angle = 0; angle < 360; angle += 5) {
    const values = ray(on, off, cx, cy, Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180));
    worst = Math.min(worst, Math.max(0, ...values.slice(1).map((c, i) => Math.min(c, values[i]))));
  }
  return Math.round(worst * 100) / 100;
}

import type { Picture } from "./decode";

/** The WCAG relative luminance of the pixel that starts at index i. */
function luminance(data: number[], i: number) {
  const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear(data[i] / 255) + 0.7152 * linear(data[i + 1] / 255) + 0.0722 * linear(data[i + 2] / 255);
}

/** The contrast of a pixel between the two pictures. 1 outside the picture: the window hides it. */
export function ratio(on: Picture, off: Picture, x: number, y: number) {
  if (x < 0 || y < 0 || x >= on.width || y >= on.height) return 1;
  const i = (y * on.width + x) * 4;
  const [a, b] = [luminance(on.data, i), luminance(off.data, i)];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** True when the black outline of the mask covers all of the pixel (no edge smoothing). */
export function solid(mask: Picture, x: number, y: number) {
  if (x < 0 || y < 0 || x >= mask.width || y >= mask.height) return false;
  const i = (y * mask.width + x) * 4;
  return Math.max(mask.data[i], mask.data[i + 1], mask.data[i + 2]) <= 2;
}

/** The solid mask pixels in a row through (x, y), in the direction (dx, dy): one line of the stroke. */
export function run(mask: Picture, x: number, y: number, dx: number, dy: number) {
  let [sx, sy] = [x, y];
  while (solid(mask, sx - dx, sy - dy)) [sx, sy] = [sx - dx, sy - dy];
  const pixels: number[][] = [];
  for (let [px, py] = [sx, sy]; solid(mask, px, py); [px, py] = [px + dx, py + dy]) pixels.push([px, py]);
  return pixels;
}

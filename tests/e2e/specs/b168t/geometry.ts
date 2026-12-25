import type { Page } from "@playwright/test";

/** The border box of the control with the focus (CSS px of the viewport), its corner radius and its outline. */
export type Shape = { x: number; y: number; w: number; h: number; r: number; offset: number; width: number };

/** Points on the centre line of the outline, 1 px apart, side by side, with the direction out: [x, y, nx, ny]. */
export function contour(s: Shape) {
  const d = s.offset + s.width / 2;
  const radius = s.r > 0 ? s.r + d : 0;
  const [left, top, right, bottom] = [s.x - d, s.y - d, s.x + s.w + d, s.y + s.h + d];
  const points: number[][] = [];
  for (const [y, ny] of [[top, -1], [bottom, 1]]) for (let x = left + radius; x <= right - radius; x++) points.push([x, y, 0, ny]);
  for (const [x, nx] of [[left, -1], [right, 1]]) for (let y = top + radius; y <= bottom - radius; y++) points.push([x, y, nx, 0]);
  const [xs, ys] = [[left + radius, right - radius], [top + radius, bottom - radius]];
  for (let a = 0; radius > 0 && a < 2 * Math.PI; a += 1 / radius) {
    const [nx, ny] = [Math.cos(a), Math.sin(a)];
    points.push([xs[nx < 0 ? 0 : 1] + radius * nx, ys[ny < 0 ? 0 : 1] + radius * ny, nx, ny]);
  }
  return points;
}

/** The shape of the control with the focus and of its outline, where Tab left the page. */
export const shapeOf = (page: Page) =>
  page.evaluate((): Shape => {
    const r = document.activeElement?.getBoundingClientRect() ?? new DOMRect();
    const s = getComputedStyle(document.activeElement ?? document.body);
    const radius = s.borderTopLeftRadius.endsWith("%") ? Infinity : parseFloat(s.borderTopLeftRadius);
    const [offset, width] = [parseFloat(s.outlineOffset), parseFloat(s.outlineWidth)];
    return { x: r.x, y: r.y, w: r.width, h: r.height, r: Math.min(radius, r.width / 2, r.height / 2), offset, width };
  });

/** The border box of the control with the focus (CSS px of the viewport), its corner radius and its outline. */
export type Shape = { x: number; y: number; w: number; h: number; r: number; offset: number; width: number };

/** The distance of a point outside the border box (negative inside). A box with no radius has square corners. */
export function distance(s: Shape, px: number, py: number) {
  const [hx, hy] = [s.w / 2, s.h / 2];
  const [qx, qy] = [Math.abs(px - s.x - hx) - hx + s.r, Math.abs(py - s.y - hy) - hy + s.r];
  if (s.r === 0) return Math.max(qx, qy);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - s.r;
}

/** True when the outline covers all of the pixel (ix, iy). Edge smoothing only partly covers the other pixels. */
export function covered(s: Shape, ix: number, iy: number) {
  return [0, 1].every((dx) =>
    [0, 1].every((dy) => {
      const d = distance(s, ix + dx, iy + dy);
      return d >= s.offset && d <= s.offset + s.width;
    }),
  );
}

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

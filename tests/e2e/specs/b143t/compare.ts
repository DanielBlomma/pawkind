import type { Picture } from "./pixels";

type Rect = [x: number, y: number, width: number, height: number];
export type Color = [red: number, green: number, blue: number];
export const [black, cream, marigold]: Color[] = [[0, 0, 0], [245, 239, 227], [227, 169, 59]];

/** The part (0 to 1) of the pixels in the area for which the test is true. at: the place of the pixel in the data. */
function share({ width }: Picture, [left, top, wide, high]: Rect, test: (at: number) => boolean) {
  let count = 0;
  for (let y = top; y < top + high; y += 1) {
    for (let x = left; x < left + wide; x += 1) count += test((y * width + x) * 4) ? 1 : 0;
  }
  return count / (wide * high);
}

const far = (a: ArrayLike<number>, at: number, b: ArrayLike<number>, bt: number) =>
  Math.max(...[0, 1, 2].map((part) => Math.abs(a[at + part] - b[bt + part])));

/** The part of the area that is different in the two pictures. JPEG changes the pixels at an edge a little. */
export const different = (a: Picture, b: Picture, area: Rect) => share(a, area, (at) => far(a.data, at, b.data, at) > 80);

/** The part of the area that has this colour. */
export const has = (a: Picture, area: Rect, color: Color) => share(a, area, (at) => far(a.data, at, color, 0) < 50);

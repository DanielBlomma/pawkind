import type { Picture } from "./controlPixels";

const channel = (value: number) => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/**
 * The boundary: the lowest contrast of the four sides, from the background outside the control to 4 px into it.
 * The checked mark: the pixels inside the boundary with 3:1 or more on the most frequent inside colour.
 */
export function boundaryAndMark({ width, height, pixels }: Picture, pad: number) {
  const luminance = (x: number, y: number) => {
    const i = (Math.round(y) * width + Math.round(x)) * 4;
    return 0.2126 * channel(pixels[i]) + 0.7152 * channel(pixels[i + 1]) + 0.0722 * channel(pixels[i + 2]);
  };
  const outside = luminance(1, 1);
  const [midX, midY] = [width / 2, height / 2];
  const sides = [
    (i: number) => luminance(i, midY),
    (i: number) => luminance(width - 1 - i, midY),
    (i: number) => luminance(midX, i),
    (i: number) => luminance(midX, height - 1 - i),
  ];
  let boundary = Infinity;
  for (const side of sides) {
    let best = 0;
    for (let i = 0; i < pad + 4; i++) best = Math.max(best, ratio(side(i), outside));
    boundary = Math.min(boundary, best);
  }
  const inside: number[] = [];
  for (let y = pad + 5; y < height - pad - 5; y++) for (let x = pad + 5; x < width - pad - 5; x++) inside.push(luminance(x, y));
  const counts = new Map<number, number>();
  for (const l of inside) counts.set(Math.round(l * 200), (counts.get(Math.round(l * 200)) ?? 0) + 1);
  const fill = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0] / 200;
  const mark = inside.filter((l) => ratio(l, fill) >= 3).length;
  return { boundary, mark };
}

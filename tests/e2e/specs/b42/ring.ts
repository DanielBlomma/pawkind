import { distance, rgbAt, rgbOf } from "./color";
import type { Pixels } from "./pixels";

/** A ring 2 px inside the edges of the screenshot (without the round corners) has only the background color. */
export function ringCheck({ width, height, seen, fill, radius }: Pixels) {
  const background = rgbOf(fill);
  let ring = 0;
  let firstRing = "";
  const checkRing = (x: number, y: number) => {
    const index = (y * width + x) * 4;
    if (distance(seen, index, background) < 48) return;
    ring++;
    firstRing ||= `(${x}, ${y}) shows ${rgbAt(seen, index)}`;
  };
  for (let x = radius; x < width - radius; x++) {
    checkRing(x, 2);
    checkRing(x, height - 3);
  }
  for (let y = radius; y < height - radius; y++) {
    checkRing(2, y);
    checkRing(width - 3, y);
  }
  return { ring, firstRing };
}

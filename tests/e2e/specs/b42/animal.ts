import { distance, rgbAt, rgbOf } from "./color";
import type { Pixels } from "./pixels";

/**
 * Each animal pixel of the reference must have the same color in the screenshot.
 * An animal pixel is far from the background in the reference, and in an area of one color (3×3).
 */
export function animalCheck({ width, height, seen, reference, fill }: Pixels) {
  const background = rgbOf(fill);
  let animal = 0;
  let wrong = 0;
  let firstWrong = "";
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const index = (y * width + x) * 4;
      const color = rgbAt(reference, index);
      if (distance(reference, index, background) <= 100) continue;
      let flat = true;
      for (let dy = -1; dy <= 1 && flat; dy++) {
        for (let dx = -1; dx <= 1 && flat; dx++) {
          if (distance(reference, ((y + dy) * width + x + dx) * 4, color) > 1) flat = false;
        }
      }
      if (!flat) continue;
      animal++;
      if (distance(seen, index, color) >= 48) {
        wrong++;
        firstWrong ||= `(${x}, ${y}) shows ${rgbAt(seen, index)} for ${color}`;
      }
    }
  }
  return { animal, wrong, firstWrong };
}

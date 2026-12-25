import { expect } from "@playwright/test";

import { black, cream, different, has } from "./compare";
import type { Picture } from "./pixels";
import type { Drawn } from "./record";

type Box = { x: number; y: number; width: number; height: number };

/** The place of a text: from the top of its letters to the bottom of its low letters. */
function boundsOf({ x, y, width, font }: Drawn) {
  const px = Number(/(\d+)px/.exec(font)?.[1]);
  return { left: x, top: y - px * 0.85, right: x + width, bottom: y + px * 0.22 };
}

/**
 * Each text is readable in the file: its pixels are the same as of the text in the font of the app, cream on black, and
 * all of it is in the text area. "Demo" and the progress are in Inter; the name of the app and the title are in Outfit.
 */
export function expectReadable(real: Picture, want: Picture, texts: Drawn[], box: Box) {
  for (const [index, drawn] of texts.entries()) {
    const { left, top, right, bottom } = boundsOf(drawn);
    expect(drawn.font).toContain(index === 1 || drawn.y > box.y + box.height - 46 ? "Inter" : "Outfit");
    expect(left >= box.x && right <= box.x + box.width && top >= box.y && bottom <= box.y + box.height, drawn.text).toBe(true);
    const place = [left, top, right - left, bottom - top].map(Math.floor) as [number, number, number, number];
    expect(different(real, want, place), `"${drawn.text}" is readable`).toBeLessThan(0.02);
    expect(has(real, place, cream), `"${drawn.text}" is cream`).toBeGreaterThan(0.05);
    expect(has(real, place, black), `"${drawn.text}" is on black`).toBeGreaterThan(0.3);
  }
}

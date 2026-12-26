import { expect } from "@playwright/test";

import type { Drawn, Made, Size } from "./types";

export const sizes = { square: [1080, 1080], vertical: [1080, 1920] } as const;
export const bothSizes = ["square", "vertical"] as const;

/** The photo area of each image. The texts are on black out of it. */
export const photoArea = { square: { y: 0, height: 648 }, vertical: { y: 720, height: 1200 } };

// Instagram and TikTok cover the first 288 px and the last 672 px, 120 px at each side, and from y 840 the right side.
// The square image has a margin.
const free = {
  square: { left: 48, right: 1032, top: 48, bottom: 1032 },
  vertical: { left: 120, right: 960, top: 288, bottom: 840 },
};

/** Each text of the image is in the free part: above its baseline is one font size, and below it a quarter. */
export function expectInFreePart({ drawn }: Made, size: Size) {
  const { left, right, top, bottom } = free[size];
  expect(drawn.length).toBeGreaterThan(3);
  for (const { text, x, y, width, font } of drawn) {
    const px = Number(/(\d+)px/.exec(font)?.[1]);
    const inside = x >= left && x + width <= right && y - px >= top && y + px / 4 <= bottom;
    expect(inside, `"${text}" at ${x}, ${y}`).toBe(true);
  }
}

const words = (drawn: Drawn[], family: string) =>
  drawn.filter((each) => each.font.includes(family)).map((each) => each.text);

/** The title lines: the texts in Outfit after the name of the app. */
export const titleLines = ({ drawn }: Made) => words(drawn, "Outfit").slice(1);
/** The progress text: the texts in Inter after the label, as one line with normal spaces. */
export const progressText = ({ drawn }: Made) => words(drawn, "Inter").slice(1).join(" ").replaceAll("\u00a0", " ");

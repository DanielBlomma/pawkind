import type { Page } from "@playwright/test";

import { installHelpers } from "./pageHelpers";
import { pagePairs } from "./pagePairs";
import { installPaintHelpers } from "./paintHelpers";
import { paintBehind } from "./svgPaint";

/**
 * Each visible text, svg paint and border, with its colour and the colour behind it. For an svg fill or stroke, the
 * pictures of the page give the colours that the browser really paints behind it (paintBehind), and no pair when it
 * paints nothing. Use it with reduced motion, so an animation does not move a shape between its pictures.
 */
export async function renderedPairs(page: Page) {
  await installHelpers(page);
  await installPaintHelpers(page);
  const { found, paints } = await page.evaluate(pagePairs);
  for (const paint of paints) {
    for (const { listed, measured, painted } of await paintBehind(page, paint)) {
      found.push({ kind: "ui", foreground: paint.colour, background: listed, measured, painted, where: paint.where });
    }
  }
  return found;
}

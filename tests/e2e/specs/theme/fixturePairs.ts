import type { Page } from "@playwright/test";

import { renderedPairs } from "./renderedPairs";
import { hex } from "./themeSteps";

/** B-79: the rendered pairs of a small fixture page on white. */
export async function fixturePairs(page: Page, body: string) {
  await page.setContent(`<html style="background:#fff"><body>${body}</body></html>`);
  return renderedPairs(page);
}

/** The pairs of a fixture page, as "kind #FOREGROUND on #BACKGROUND". */
export const pairsOf = async (page: Page, body: string) =>
  (await fixturePairs(page, body)).map((pair) => `${pair.kind} ${hex(pair.foreground)} on ${hex(pair.background)}`);

/** An svg of 80 × 80 pixels with a 24 × 24 viewBox. */
export const svg = (shapes: string, style = "") => `<svg width="80" height="80" viewBox="0 0 24 24" style="${style}">${shapes}</svg>`;

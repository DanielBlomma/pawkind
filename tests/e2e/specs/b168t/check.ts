import { expect, type Page } from "@playwright/test";

import { measure } from "./ring";
import { keep, type Tile } from "./tiles";

/** Checks the Tab stop: an outline style, 2 CSS px or more, less than 4 px of the outline below 3:1. Returns its name. */
export async function check(page: Page, decoder: Page, tiles: Tile[], theme: string) {
  const m = await measure(page, decoder);
  if (!m) return null;
  expect.soft(m.style, m.name).not.toBe("none");
  expect.soft(m.css, m.name).toBeGreaterThanOrEqual(2);
  expect.soft(m.inside, `${m.name}: the outline is inside the window`).toBe(true);
  expect.soft(m.failed, `${m.name}: px of the outline with no 2 adjacent pixels at 3:1`).toBeLessThan(4);
  keep(tiles, theme, m);
  return m.name;
}

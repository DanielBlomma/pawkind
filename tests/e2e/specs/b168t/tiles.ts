import { expect, type Page } from "@playwright/test";

import { measure } from "./ring";

/** The result of measure(): the worst contrast, the px below 3:1, the 2 PNG pictures, the pixels below 3:1. */
export type Measure = { name: string; style: string; css: number; worst: number; failed: number; on: string; off: string; bad: number[][] };
export type Tile = Measure & { label: string };

/** The Tab stops in the proof pictures: the header, the dark hero, the light sections, the map and the footer. */
const shown = [/^a "Donate"$/, /^a "Find an animal/, /shelters · /, /^button "Medical care"$/, /^a "Vaccines/, /^button "Penang"$/, /Bahasa Melayu"$/];

/** The same rules as the checks of check(). Less than 4 px below 3:1: the line of text over an outline is not a fault. */
export const passes = (m: Measure) => m.style !== "none" && m.css >= 2 && m.failed < 4;

/** Keeps a tile for each Tab stop below 3:1 (30 at most), and for the first Tab stop of each kind in shown. */
function keep(tiles: Tile[], theme: string, m: Measure) {
  const label = `${theme}: ${m.name}: ${m.style} ${m.css} px, worst ${m.worst.toFixed(2)}:1, ${m.failed} px below 3:1: ${passes(m) ? "PASS" : "FAIL"}`;
  const seen = tiles.some((t) => t.label.startsWith(`${theme}: ${m.name}:`));
  const failed = !passes(m) && tiles.filter((t) => !passes(t)).length < 30;
  if (failed || (!seen && shown.some((p) => p.test(m.name)))) tiles.push({ ...m, label });
}

/** Checks the Tab stop: an outline style, 2 CSS px or more, less than 4 px of the outline below 3:1. Returns its name. */
export async function check(page: Page, decoder: Page, tiles: Tile[], theme: string) {
  const m = await measure(page, decoder);
  if (!m) return null;
  expect.soft(m.style, m.name).not.toBe("none");
  expect.soft(m.css, m.name).toBeGreaterThanOrEqual(2);
  expect.soft(m.failed, `${m.name}: px of the outline with no 2 adjacent pixels at 3:1`).toBeLessThan(4);
  keep(tiles, theme, m);
  return m.name;
}

import type { Page } from "@playwright/test";

/** The Tab stops in the proof pictures: the header, the dark hero, the light sections, the map and the footer. */
export const shown = [/^a "Donate"$/, /^a "Find an animal/, /shelters · /, /^button "Medical care"$/, /^a "Vaccines/, /^button "Penang"$/, /Bahasa Melayu"$/];

export type Tile = { label: string; png: string };

/** A picture of the control with the focus and 24 px of the page around it. */
export async function tile(page: Page, label: string): Promise<Tile> {
  const r = await page.evaluate(() => (document.activeElement as HTMLElement).getBoundingClientRect().toJSON());
  const view = page.viewportSize() ?? { width: 0, height: 0 };
  const [x, y] = [Math.max(0, r.x - 24), Math.max(0, r.y - 24)];
  const clip = { x, y, width: Math.min(view.width, r.right + 24) - x, height: Math.min(view.height, r.bottom + 24) - y };
  return { label, png: (await page.screenshot({ clip, animations: "disabled" })).toString("base64") };
}

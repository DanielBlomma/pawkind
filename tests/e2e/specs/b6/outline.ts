import { expect, type Page } from "@playwright/test";

import { outlineContrast } from "./contrast";
import { rgba } from "./decode";

const outline = (colour: string) => (document.activeElement as HTMLElement).style.setProperty("outline-color", colour, "important");

/**
 * Checks the outline that a user sees on the focused control: the pixels around it with the outline and with a
 * transparent outline. At least one ring of pixels (the perimeter of the control) must change with 3:1 contrast.
 */
export async function expectSeenOutline(page: Page, name: string) {
  const box = await page.evaluate(() => document.activeElement!.getBoundingClientRect().toJSON());
  const view = page.viewportSize()!;
  const x = Math.max(0, Math.floor(box.left - 8));
  const y = Math.max(0, Math.floor(box.top - 8));
  const width = Math.min(view.width, Math.ceil(box.right + 8)) - x;
  const height = Math.min(view.height, Math.ceil(box.bottom + 8)) - y;
  const shot = async () => (await page.screenshot({ clip: { x, y, width, height }, animations: "disabled" })).toString("base64");
  const seen = await shot();
  await page.evaluate(outline, "transparent");
  const hidden = await shot();
  await page.evaluate(outline, "");
  const blank = await page.context().newPage();
  const [a, b] = await blank.evaluate(rgba, [seen, hidden]);
  await blank.close();
  let changed = 0;
  for (let i = 0; i < a.length; i += 4) {
    const rgb = (p: number[]) => `rgb(${p[i]}, ${p[i + 1]}, ${p[i + 2]})`;
    if (outlineContrast(rgb(a), [rgb(b)]) >= 3) changed++;
  }
  expect(changed, `${name}: outline pixels with 3:1 contrast`).toBeGreaterThanOrEqual(2 * (box.width + box.height));
}

import { expect, type Page } from "@playwright/test";

import { focusOf } from "../theme/focus";
import { check } from "./ring";
import { shown, tile, type Tile } from "./tiles";

/** B-168 K2: Tab and a check of each Tab stop until the body has the focus (max presses). Returns the names. */
export async function walk(page: Page, decoder: Page, max: number, tiles: Tile[], theme: string) {
  const names: string[] = [];
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab");
    const name = await check(page, decoder);
    if (!name) return names;
    names.push(name);
    const label = `${theme}: ${name}`;
    if (shown.some((p) => p.test(name)) && !tiles.some((t) => t.label === label)) tiles.push(await tile(page, label));
  }
  throw new Error(`The body did not get the focus after ${max} Tab presses`);
}

/**
 * From the first Tab stop, presses Tab to "See all" and Enter. Measures the outline of each campaign link that it adds:
 * the first link gets the focus, and Tab goes to the next links.
 */
export async function seeAll(page: Page, decoder: Page, names: string[]) {
  const links = page.locator('main a[href*="/campaigns/"]');
  const before = await links.count();
  const index = names.findIndex((name) => name.startsWith('button "See all'));
  expect(index, "the Tab order has See all").toBeGreaterThan(0);
  for (let i = 0; i < index; i++) await page.keyboard.press("Tab");
  expect((await focusOf(page))?.name).toBe(names[index]);
  await page.keyboard.press("Enter");
  await expect.poll(() => links.count()).toBeGreaterThan(before);
  const added = (await links.count()) - before;
  for (let i = 0; i < added; i++) {
    if (i > 0) await page.keyboard.press("Tab");
    expect(await page.evaluate(() => document.activeElement?.getAttribute("href"))).toContain("/campaigns/");
    expect(await check(page, decoder)).not.toBeNull();
  }
  return added;
}

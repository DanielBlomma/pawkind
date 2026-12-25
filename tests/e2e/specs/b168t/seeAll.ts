import { expect, type Page } from "@playwright/test";

import { focusOf } from "../theme/focus";
import { check } from "./check";
import type { Tile } from "./tiles";

/** The links of the campaign cards on Discover, in their order. */
const links = (page: Page) => page.locator("ul.browse-list a[href]").evaluateAll((all) => all.map((a) => a.getAttribute("href")));

/**
 * B-168 K2: from the first Tab stop, Tab to "See all" and Enter. The first new campaign link must get the focus, and
 * Tab must go to each next new link. Each new link must have the outline. Returns the count of new links.
 */
export async function seeAll(page: Page, decoder: Page, names: string[], tiles: Tile[], theme: string) {
  const before = await links(page);
  const index = names.findIndex((name) => name.startsWith('button "See all'));
  expect(index, "the Tab order has See all").toBeGreaterThan(0);
  for (let i = 0; i < index; i++) await page.keyboard.press("Tab");
  expect((await focusOf(page))?.name).toBe(names[index]);
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await links(page)).length).toBeGreaterThan(before.length);
  const after = await links(page);
  expect(after.slice(0, before.length), "the first cards stay").toEqual(before);
  for (const [i, href] of after.slice(before.length).entries()) {
    if (i > 0) await page.keyboard.press("Tab");
    expect(await page.evaluate(() => document.activeElement?.getAttribute("href")), "the next new link").toBe(href);
    expect(await check(page, decoder, tiles, theme)).not.toBeNull();
  }
  return after.length - before.length;
}

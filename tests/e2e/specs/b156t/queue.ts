import { readFile } from "node:fs/promises";

import { expect, type Locator, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { fill } from "../b66/public";

/** The link to the evidence file in an item of the review queue, by the name that a screen reader gives. */
export function fileLink(item: Locator, locale: Loc, title: string, type: string) {
  const name = fill(texts[locale].Moderation.evidenceLink.replace(/<\/?n>/g, ""), { name: title, type });
  return item.getByRole("link", { name, exact: true });
}

/** Presses Tab from the start of the page content until the link has the focus. A long queue has more controls to pass. */
export async function tabTo(page: Page, link: Locator) {
  await page.getByRole("heading", { level: 1 }).click();
  await expect(link).not.toBeFocused();
  const controls = await page.locator("a, button, input, select, textarea, summary").count();
  for (let i = 0; i < controls; i++) {
    await page.keyboard.press("Tab");
    if (await link.evaluate((node) => node === document.activeElement)) return;
  }
  throw new Error("Tab did not come to the link");
}

const place = (page: Page) => page.evaluate(() => [location.href, scrollY]);

/** The file that this action on the link downloads. The queue stays open at the same place. */
export async function downloaded(page: Page, link: Locator, action: () => Promise<void>) {
  await link.scrollIntoViewIfNeeded();
  const before = await place(page);
  const [download] = await Promise.all([page.waitForEvent("download"), action()]);
  expect(await download.failure()).toBeNull();
  expect(await place(page)).toEqual(before);
  expect(page.context().pages()).toHaveLength(1);
  return { name: download.suggestedFilename(), bytes: await readFile(await download.path()) };
}

/** A user sees which element has the focus. */
export async function expectFocusRing(element: Locator) {
  const [style, width, color] = await element.evaluate((node) => {
    const { outlineStyle, outlineWidth, outlineColor } = getComputedStyle(node);
    return [outlineStyle, outlineWidth, outlineColor];
  });
  // rgb(...) has no transparency. A transparent colour is rgba(...).
  expect([style, parseFloat(width) >= 2, color]).toEqual(["solid", true, expect.stringMatching(/^rgb\(/)]);
}

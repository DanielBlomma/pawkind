import { expect, type Locator, type Page } from "@playwright/test";

export const locales = ["en", "ms"] as const;
export const widths = [1280, 390] as const;

/** The proof pictures go to .orkestern/bevis/ of the repo. The motor reads them; git does not keep them. */
export const picture = (name: string) => new URL(`../../../../../.orkestern/bevis/${name}.png`, import.meta.url).pathname;

/**
 * The user sees the element: it has a size, the element at its centre is the element or a child of it, and it and
 * its parents are not transparent or hidden. toBeVisible() alone accepts opacity 0 and a cover.
 */
export async function expectSeen(target: Locator) {
  await target.scrollIntoViewIfNeeded();
  const seen = await target.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    let shown = box.width > 0 && box.height > 0 && hit !== null && element.contains(hit);
    for (let item: Element | null = element; item; item = item.parentElement) {
      const style = getComputedStyle(item);
      if (Number(style.opacity) < 0.5 || style.visibility !== "visible") shown = false;
    }
    return shown;
  });
  expect(seen, `${target} is not seen`).toBe(true);
}

/** Each link and button in main is 44×44 CSS px or more. */
export async function expectTargets(page: Page) {
  for (const control of await page.locator("main a, main button").all()) {
    const box = await control.boundingBox();
    const name = (await control.textContent())?.trim();
    expect(box?.width, name).toBeGreaterThanOrEqual(44);
    expect(box?.height, name).toBeGreaterThanOrEqual(44);
  }
}

/** No horizontal scroll at the width of the viewport. */
export async function expectNoScroll(page: Page, width: number) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
}

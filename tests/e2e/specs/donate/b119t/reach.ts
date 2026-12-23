import { expect, type Page } from "@playwright/test";

/** Tab from the top of the page reaches each link, button and field in main, and the header link with this name. */
export async function reachEach(page: Page, headerLink?: string) {
  const count = await page.getByRole("main").locator("a[href], button, input, select, textarea").evaluateAll((all) => {
    all.forEach((element, index) => element.setAttribute("data-k5", String(index)));
    return all.length;
  });
  expect(count).toBeGreaterThan(0);
  await page.locator("body").evaluate((body) => body.focus());
  const reached = new Set<string>();
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press("Tab");
    reached.add(await page.evaluate(() => {
      const element = document.activeElement;
      const nav = element?.closest("nav") && element.textContent?.trim();
      return element?.getAttribute("data-k5") ?? (nav ? `nav:${nav}` : "");
    }));
  }
  const missing = [...Array(count).keys()].map(String).filter((key) => !reached.has(key));
  expect(missing, "controls in main that Tab did not reach").toEqual([]);
  if (headerLink) expect(reached.has(`nav:${headerLink}`), "the header link").toBe(true);
}

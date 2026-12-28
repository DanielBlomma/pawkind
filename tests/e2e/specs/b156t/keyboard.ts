import { expect, type Locator, type Page } from "@playwright/test";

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

/** A user sees which element has the focus. */
export async function expectFocusRing(element: Locator) {
  const [style, width, color] = await element.evaluate((node) => {
    const { outlineStyle, outlineWidth, outlineColor } = getComputedStyle(node);
    return [outlineStyle, outlineWidth, outlineColor];
  });
  // rgb(...) has no transparency. A transparent colour is rgba(...).
  expect([style, parseFloat(width) >= 2, color]).toEqual(["solid", true, expect.stringMatching(/^rgb\(/)]);
}

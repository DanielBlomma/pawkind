import { expect, type Locator } from "@playwright/test";

/** Each element of the locator is seen: not hidden by opacity or visibility, with a drawn size above 0 (#3382). */
export async function expectSeen(locator: Locator) {
  const count = await locator.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const seen = () =>
      locator.nth(i).evaluate((element) => {
        const box = element.getBoundingClientRect();
        const shown = element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
        return shown && box.width > 0 && box.height > 0;
      });
    await expect.poll(seen).toBe(true);
  }
}

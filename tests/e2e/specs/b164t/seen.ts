import { expect, type Locator, type Page } from "@playwright/test";

import { messages } from "../not-found/messages";

/** The user sees the element: it is drawn, not transparent or hidden, has a size, and is in the viewport. */
async function expectSeen(element: Locator) {
  const drawn = await element.evaluate((node) =>
    node.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
  );
  expect(drawn).toBe(true);
  const box = await element.boundingBox();
  expect(box?.width).toBeGreaterThan(0);
  expect(box?.height).toBeGreaterThan(0);
  await expect(element).toBeInViewport();
}

/** At 1280 and 390 px, the user sees the English 404 heading, text and Discover link. BEVIS_DIR saves pictures. */
export async function seeAtWidths(page: Page, picture?: string) {
  const { NotFound } = messages.en;
  const main = page.getByRole("main");
  for (const [width, height] of [
    [1280, 800],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await expectSeen(page.getByRole("heading", { level: 1, name: NotFound.title }));
    await expectSeen(main.getByText(NotFound.text));
    await expectSeen(main.getByRole("link", { name: NotFound.link }));
    if (picture && process.env.BEVIS_DIR) {
      await page.screenshot({ path: `${process.env.BEVIS_DIR}/${picture}-${width}.png` });
    }
  }
}

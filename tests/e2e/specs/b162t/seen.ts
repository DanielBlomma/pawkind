import { expect, type Locator, type Page } from "@playwright/test";

import { messages, type Locale } from "../not-found/messages";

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

/** At 1280 and 390 px, the user sees the 404 heading and text. With BEVIS_DIR, it saves the pictures. */
export async function seeAtWidths(page: Page, locale: Locale, pictures: string[]) {
  const { NotFound } = messages[locale];
  for (const [width, height] of [
    [1280, 800],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await expectSeen(page.getByRole("heading", { level: 1, name: NotFound.title }));
    await expectSeen(page.getByRole("main").getByText(NotFound.text));
    for (const name of process.env.BEVIS_DIR ? pictures : []) {
      await page.screenshot({ path: `${process.env.BEVIS_DIR}/${name}-${width}.png` });
    }
  }
}

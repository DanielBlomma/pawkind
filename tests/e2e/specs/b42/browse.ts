import path from "node:path";

import { expect, type Locator, type Page } from "@playwright/test";

import { seeAllCards } from "../seeAll";
import { expectFullDrawing } from "./fullDrawing";

/** The screenshots of the proof go to BEVIS_DIR, only when it is set. The picture is the viewport at the element. */
export async function proof(page: Page, name: string, at: Locator) {
  const dir = process.env.BEVIS_DIR;
  if (!dir) return;
  await at.evaluate((element) => element.scrollIntoView({ block: "start" }));
  await page.screenshot({ path: path.join(dir, `${name}.png`) });
}

export async function expectDemoMark(container: Locator) {
  const mark = container.locator(".demo-label");
  await expect(mark).toBeVisible();
  await expect(mark).toHaveText("Demo");
}

/** The browse page: each of the 8 cards (cats and dogs) shows the full drawing and the Demo mark. */
export async function checkBrowse(page: Page, locale: string, where: string) {
  await seeAllCards(page);
  const cards = page.locator(".browse-list > li");
  await expect(cards).toHaveCount(8);
  const species = new Set<string>();
  for (const [index, card] of (await cards.all()).entries()) {
    const image = card.locator("img.browse-image");
    const src = (await image.getAttribute("src")) ?? "";
    species.add(path.basename(src, ".svg"));
    await expectFullDrawing(image, `${where} /${locale} card ${index + 1} (${src})`);
    await expectDemoMark(card);
  }
  expect([...species].sort()).toEqual(["cat", "dog"]);
}

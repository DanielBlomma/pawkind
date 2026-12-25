import { expect, test, type Locator, type Page } from "@playwright/test";

import { openKit } from "../b139t/kit";
import { seriousAxeTargets } from "../axeSteps";
import { locales, texts } from "../b19/login";
import { applyTheme, themes } from "../themes";
import { campaignUrl, hold } from "./change";
import { imageOf, openDemo, sizes } from "./kit";
import { push } from "./push";

/** No critical or serious axe issue on the page in each theme at 1280 and 390, with this text in the two notes. */
async function scan(page: Page, notes: Locator[], said: string[]) {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 844 });
    for (const theme of themes) {
      await applyTheme(page, theme);
      for (const [index, note] of notes.entries()) await expect(note).toHaveText(said[index]);
      expect(await seriousAxeTargets(page), `${said[0]} ${width} ${theme}`).toEqual([]);
    }
  }
}

// B-143 K4 (tester): the open Share kit in each state of the images: ready, the wait, downloaded, and the error with and
// without a preview. The failed answer logs a console error, so this spec has no console check.
for (const locale of locales) {
  test(`k4 /${locale}: no serious axe issue in each state of the images`, async ({ page }) => {
    test.setTimeout(240_000);
    const t = texts[locale].ShareKit;
    const kit = await openDemo(page, locale);
    const [square, vertical] = sizes.map((size) => imageOf(kit, size, locale));
    const notes = [square.note, vertical.note];
    await scan(page, notes, ["", ""]);
    const release = await hold(page, campaignUrl);
    for (const { button } of [square, vertical]) await button.click();
    await scan(page, notes, [t.making, t.making]);
    release();
    await scan(page, notes, sizes.map((size) => t.image[size].done));
    await push(page, kit, "square", locale);

    await page.unroute(campaignUrl);
    await page.route(campaignUrl, (route) => route.fulfill({ status: 502, json: {} }));
    await page.reload();
    await openKit(kit);
    await expect(kit.locator(".share-image-preview")).toHaveText([t.noPreview, t.noPreview]);
    for (const { button } of [square, vertical]) await button.click();
    await scan(page, notes, [t.notMade, t.notMade]);
  });
}

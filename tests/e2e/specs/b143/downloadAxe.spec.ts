import { expect, test } from "@playwright/test";

import { noSeriousIssue } from "../b139t/axeThemes";
import { kitOf, postsOf } from "../b139t/kit";
import { shot } from "../b139t/shots";
import { locales, texts } from "../b19/login";
import { download } from "./download";
import { partOf } from "./part";

/**
 * B-143 criterion 4, demo shelter: no serious axe issue after an error and after a download, in each theme, at 1280 and
 * 390. The failed answer logs a console error, so this spec has no console check.
 */
for (const locale of locales) {
  test(`${locale}: an error, then a new push that downloads, have no serious axe issue`, async ({ page }) => {
    test.setTimeout(120_000);
    const t = texts[locale].ShareKit;
    await page.route("**/api/campaigns/milo-vaccines", (route) => route.fulfill({ status: 502, json: {} }));
    await page.goto(`/${locale}/shelters/demo`);
    const kit = kitOf(page, "card-milo-vaccines");
    await kit.locator("summary").click();
    await expect(postsOf(kit)).toHaveCount(6, { timeout: 25_000 });
    await expect(kit.locator(".share-image-preview")).toHaveText([t.noPreview, t.noPreview]);
    const { button, note } = partOf(kit, "square", locale);
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(note).toHaveText(t.notMade);
    await expect(button).toBeFocused();
    await noSeriousIssue(page, kit, note, t.notMade);

    await page.unroute("**/api/campaigns/milo-vaccines");
    await download(page, kit, "square", locale);
    await noSeriousIssue(page, kit, note, t.image.square.done);
    if (locale === "ms") await shot(page, "k4", kit);
  });
}

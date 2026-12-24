import { expect } from "@playwright/test";

import { locales, texts } from "../../../b19/login";
import { checkPage, picture, widths } from "../../../b19t/steps";
import { approvedShelter, saveInApi } from "../../../b22/steps";
import { openPreview } from "../../../b64t/flow";
import { test } from "../../../consoleErrors";
import { expectNoRejected, expectNoWaiting, intro } from "./checks";

/** B-65 K4 comparison: an approved shelter sees Send to the moderator (B-66), and no review status. */
for (const width of widths) for (const locale of locales) {
  test(`b65t ${locale}, ${width}: the preview of an approved shelter`, async ({ page }) => {
    const d = texts[locale].DraftEditor;
    const main = page.getByRole("main");
    await page.setViewportSize({ width, height: 900 });
    await approvedShelter(page, locale);
    await saveInApi(page, locale);
    await openPreview(page, locale);
    await expect(main.getByRole("button", { name: d.send })).toBeVisible();
    await expect(main.getByRole("status")).toHaveCount(0);
    await expectNoWaiting(page);
    await expectNoRejected(page);
    await expect(intro(page)).toHaveText(d.previewIntroSend);
    await checkPage(page);
    await picture(page, `approved-${locale}-${width}`);
  });
}

import { expect } from "@playwright/test";

import { locales, texts } from "../../../b19/login";
import { checkPage, picture, widths } from "../../../b19t/steps";
import { approvedShelter, saveInApi } from "../../../b22/steps";
import { introOf, openPreview } from "../../../b64t/flow";
import { oldApprove } from "../../../b64t/sendIntro";
import { expectSeen } from "../../../b158t/seen";
import { test } from "../../../consoleErrors";
import { expectNoRejected, expectNoWaiting } from "./checks";

/** B-65 K4 comparison: an approved shelter sees Send to the moderator (B-66), and no review status. */
for (const width of widths) for (const locale of locales) {
  test(`b65t ${locale}, ${width}: the preview of an approved shelter`, async ({ page }) => {
    const d = texts[locale].DraftEditor;
    const main = page.getByRole("main");
    await page.setViewportSize({ width, height: 900 });
    await approvedShelter(page, locale);
    await saveInApi(page, locale);
    await openPreview(page, locale);
    await expectSeen(main.getByRole("button", { name: d.send }));
    // plan-b158: the old Approve and publish button of the shelter is not there, in en or in ms.
    for (const loc of locales) {
      await expect(page.getByRole("button", { name: oldApprove[loc], includeHidden: true })).toHaveCount(0);
    }
    await expect(main.getByRole("status").filter({ hasText: texts[locale].Shelter.waiting })).toHaveCount(0);
    await expectNoWaiting(page);
    await expectNoRejected(page);
    await expect(introOf(page)).toHaveText(d.previewIntroOnly);
    await checkPage(page);
    await picture(page, `approved-${locale}-${width}`);
  });
}

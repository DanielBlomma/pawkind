import { expect, type Page } from "@playwright/test";

import { locales, texts, type Loc } from "../../../b19/login";
import { checkPage, picture, widths } from "../../../b19t/steps";
import { newShelter, signUpWith } from "../../../b62/signup";
import { draftPreview, openPreview } from "../../../b64t/flow";
import { test } from "../../../consoleErrors";
import { expectNoApprove, expectNoRejected, intro } from "./checks";

/** The waiting status box, no button, no rejected status, then the B-64 intro (#3076). */
async function expectWaiting(page: Page, locale: Loc) {
  const { Shelter: s, DraftEditor: d } = texts[locale];
  const status = page.getByRole("main").getByRole("status");
  await expect.soft(status.getByText(s.waiting, { exact: true })).toBeVisible();
  await expect.soft(status.getByText(s.waitingText, { exact: true })).toBeVisible();
  await expectNoApprove(page);
  await expectNoRejected(page);
  await expect.soft(intro(page)).toHaveText(d.previewIntroWaiting);
}

/** B-65 K4: a shelter that waits for review keeps the waiting status in the preview, and has no button. */
for (const width of widths) for (const locale of locales) {
  test(`b65t ${locale}, ${width}: the preview of a waiting shelter, also after Back to edit`, async ({ page }) => {
    test.setTimeout(180_000); // Soft checks wait 5 s each when they fail; the test must reach all of them.
    await page.setViewportSize({ width, height: 900 });
    await signUpWith(page, newShelter(), locale);
    await expect(page).toHaveURL(`/${locale}/shelters`);
    await draftPreview(page, locale);
    await expectWaiting(page, locale);
    await checkPage(page);
    await picture(page, locale === "en" ? `k4-${width}` : `waiting-ms-${width}`);

    await page.getByRole("main").getByRole("button", { name: texts[locale].DraftEditor.backToEdit }).click();
    await openPreview(page, locale);
    await expectWaiting(page, locale);
  });
}

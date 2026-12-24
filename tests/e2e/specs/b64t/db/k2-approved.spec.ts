import { expect } from "@playwright/test";

import { locales, texts } from "../../b19/login";
import { test } from "../../b66/restore";
import { newShelter, signUpWith } from "../../b62/signup";
import { approve, waitingIdOf } from "../../b62t/review";
import { draftPreview, openPreview } from "../flow";
import { expectIntro } from "../intro";
import { expectSendIntro } from "../sendIntro";

/** B-64 K2: after the approval, the same draft of a shelter that waited shows the send intro of B-66. */
for (const locale of locales) {
  test(`${locale}: the preview intro changes when the shelter is approved`, async ({ page }) => {
    const shelter = newShelter();
    await signUpWith(page, shelter, locale);
    await expect(page).toHaveURL(`/${locale}/shelters`);
    await draftPreview(page, locale);
    await expectIntro(page, locale, true);
    approve(waitingIdOf(shelter.email));
    await page.reload();
    await openPreview(page, locale);
    await expectSendIntro(page, locale);
    await expect(page.getByRole("main").getByText(texts[locale].DraftEditor.previewIntroWaiting)).toHaveCount(0);
  });
}

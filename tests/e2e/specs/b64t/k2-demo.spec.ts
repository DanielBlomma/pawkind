import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, texts } from "../b19/login";
import { picture, widths } from "../b19t/steps";
import { axeInEachTheme } from "../b62/axe";
import { newShelter, signUpWith } from "../b62/signup";
import { approve, waitingIdOf } from "../b62t/review";
import { draftPreview, openPreview } from "./flow";
import { expectIntro } from "./intro";
import { expectSendIntro } from "./sendIntro";
import { setTheme, themes } from "../themes";

/** B-64 K2: the demo shelter keeps the old preview intro. */
for (const width of widths) for (const locale of locales) {
  test(`${locale}, ${width}: the preview intro of the demo shelter`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/${locale}/shelters/demo`);
    await draftPreview(page, locale);
    await expectIntro(page, locale, false);
    await axeInEachTheme(page);
    await setTheme(page, themes[0]);
    await picture(page, locale === "en" ? `k2-demo-${width}` : `k2-demo-ms-${width}`);
  });
}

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

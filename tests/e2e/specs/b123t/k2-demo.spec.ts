import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, texts } from "../b19/login";
import { widths } from "../b19t/steps";
import { expectDraftCard, publishWithKeys } from "./flow";
import { checkPage, shot } from "./look";
import { cards, openDemo, saveNew } from "./steps";

/** B-123 K2 and K5: the demo shelter, from a new campaign to the preview, "Approve and publish" and Published. */
for (const width of widths) for (const locale of locales) {
  test(`${locale}, ${width}: the demo shelter publishes a new campaign`, async ({ page }) => {
    const t = texts[locale];
    const luna = t.NewCampaign.campaignName.replace("{animal}", "Luna");
    const title = `Rex ${locale} ${width}`;
    await page.setViewportSize({ width, height: 900 });
    await openDemo(page, locale);
    await saveNew(page, locale);
    await expect(page).toHaveURL(`/${locale}/shelters/demo`);
    await expectDraftCard(page, locale, luna);
    await publishWithKeys(page, locale, luna, title);
    await expect(page).toHaveURL(`/${locale}/shelters/demo`);
    await expect(cards(page, title)).toHaveCount(1);
    await expect(cards(page, title)).toContainText(t.Shelter.status.published);
    await expect(cards(page, luna)).toHaveCount(0);
    await checkPage(page);
    await shot(page, cards(page, title), locale === "en" ? `k2-${width}` : `k2-ms-${width}`);
  });
}

import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, texts } from "../b19/login";
import { widths } from "../b19t/steps";
import { expectDraftCard, publishWithKeys } from "./flow";
import { checkPage } from "./look";
import { shot } from "./shot";
import { cards, openDemo, saveNew } from "./steps";
import { approveDemo } from "../demoStore";
import { expectSeen } from "../b158t/seen";

/** B-123 K2 and K5, B-181: the demo shelter, from a new campaign to the preview and the send; Published after the demo moderator. */
for (const width of widths) for (const locale of locales) {
  test(`${locale}, ${width}: the demo shelter publishes a new campaign`, async ({ page }) => {
    const t = texts[locale];
    const luna = t.NewCampaign.campaignName.replace("{animal}", "Luna");
    const title = `Rex ${locale} ${width}`;
    await page.setViewportSize({ width, height: 900 });
    await openDemo(page, locale);
    await saveNew(page, locale);
    await expect(page).toHaveURL(`/${locale}/shelters/demo`);
    await expectDraftCard(page, locale, luna, "k2");
    await publishWithKeys(page, locale, luna, title, "k2");
    await expect(page).toHaveURL(`/${locale}/shelters/demo`);
    await expect(cards(page, title)).toHaveCount(1);
    await expectSeen(cards(page, title).getByText(t.Shelter.status.waiting));
    await approveDemo(page);
    await page.reload();
    // The browser reads the demo store after the reload: wait for the status, then check that it is seen.
    const published = cards(page, title).getByText(t.Shelter.status.published);
    await expect(published).toHaveCount(1);
    await expectSeen(published);
    await expect(cards(page, luna)).toHaveCount(0);
    await checkPage(page);
    await shot(page, cards(page, title), "k2", locale);
  });
}

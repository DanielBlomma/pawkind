import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, texts } from "../b19/login";
import { widths } from "../b19t/steps";
import { approvedShelter, saveInApi } from "../b22/steps";
import { expectDraftCard, publishWithKeys } from "./flow";
import { checkPage, shot } from "./look";
import { cards } from "./steps";

/** B-123 K3 and K5: an approved shelter that is logged in sends a new campaign to review with "Approve and publish". */
for (const width of widths) for (const locale of locales) {
  test(`${locale}, ${width}: an approved shelter sends a new campaign to review`, async ({ page }) => {
    const t = texts[locale];
    const main = page.getByRole("main");
    const title = `Rex ${locale} ${width}`;
    await page.setViewportSize({ width, height: 900 });
    await approvedShelter(page, locale);
    await saveInApi(page, locale);
    const draft = await main.getByLabel(t.DraftEditor.parts.title).inputValue();
    await main.getByRole("link", { name: t.DraftEditor.backToDashboard }).click();
    await expect(page).toHaveURL(`/${locale}/shelters`);
    await expectDraftCard(page, locale, draft);
    await publishWithKeys(page, locale, draft, title);
    await expect(page).toHaveURL(`/${locale}/shelters`);
    await expect(cards(page, title)).toHaveCount(1);
    await expect(cards(page, title)).toContainText(t.Shelter.status.inReview);
    await expect(main.getByRole("listitem").filter({ hasText: t.Shelter.status.draft })).toHaveCount(0);
    await page.reload();
    await expect(cards(page, title)).toContainText(t.Shelter.status.inReview);
    await checkPage(page);
    await shot(page, cards(page, title), locale === "en" ? `k3-${width}` : `k3-ms-${width}`);
  });
}

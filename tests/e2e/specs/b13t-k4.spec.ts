import { expect, test } from "@playwright/test";

import { locales, noConsoleErrors, texts } from "./b12t";
import { proof } from "./b12t-proof";
import { tipsRegion } from "./b122t/see";
import { openDraft } from "./b13t";
import { checkTips } from "./b13t-tips";
import { seeAllCards } from "./seeAll";

// K4: the tips are coaching: three points or fewer, no score, Publish works. Discover does not show the campaign.
for (const locale of locales) {
  test(`${locale}: K4 the photo tips are coaching only and do not block Publish`, async ({ page }) => {
    const [t, main] = [texts[locale].DraftEditor, page.getByRole("main")];
    const done = noConsoleErrors(page);
    await checkTips(page, locale);
    await proof(page, locale === "en" ? "k4" : "k4-ms");
    await openDraft(page, locale, { name: "Zuzu", species: "dog", age: "", care: "Leg cast", target: "800" });
    await expect(tipsRegion(page, locale)).toHaveCount(0);
    await main.getByRole("button", { name: t.preview }).click();
    await main.getByRole("button", { name: t.approve }).click();
    const card = main.getByRole("listitem").filter({ hasText: "Zuzu" });
    await expect(card).toContainText(texts[locale].Shelter.status.published);
    await proof(page, locale === "en" ? "k4-dashboard" : "k4-ms-dashboard");
    const b = texts[locale].Browse;
    await page.goto(`/${locale}`);
    await expect(main.locator("h1")).toHaveText(b.title.replace(/<\/?accent>/g, ""));
    await seeAllCards(page);
    await expect(main.locator(".browse-list > li")).toHaveCount(8);
    await expect(main).not.toContainText("Zuzu");
    done();
  });
}

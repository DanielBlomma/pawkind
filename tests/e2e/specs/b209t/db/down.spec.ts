import { expect } from "@playwright/test";

import { locales, texts } from "../../b19/login";
import { downPort } from "../../b20t/down";
import { startGate } from "../../donate/b21t/gate";
import { expectMarked, markedTexts } from "../marked";
import { test } from "../member";
import { expectCampaign, typeOfHelp } from "../page";
import { other } from "../texts";

// B-209: the API does not answer, and then it answers again. Try again gets the list with a server action.
test.skip(!downPort, "Only for the API down run (down.config.ts).");
for (const locale of locales) {
  test(`/${locale}/sponsors: the error state has no card, and Try again gives the lang of the original text`, async ({ page, campaigns }) => {
    const [t, lang] = [texts[locale].Browse, other[locale]];
    const original = campaigns[lang];
    const main = page.getByRole("main");
    await page.goto(`/${locale}/sponsors`);
    await expect(main.getByRole("status").filter({ hasText: t.loadError })).toBeVisible();
    await expect(main.getByRole("checkbox")).toHaveCount(0);
    await expect(main.getByRole("listitem")).toHaveCount(0);
    await expectMarked(page, locale, []);
    const gate = await startGate();
    try {
      await main.getByRole("button", { name: t.tryAgain }).click();
      await expectCampaign(page, locale, original, false);
      await expectMarked(page, locale, markedTexts(lang, locale, [], [original]));
      await typeOfHelp(page, locale).selectOption(original.cause);
      await expectCampaign(page, locale, original, true);
      await expectMarked(page, locale, markedTexts(lang, locale, [original], [original]));
    } finally {
      await gate.stop();
    }
  });
}

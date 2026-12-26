import { expect } from "@playwright/test";

import { locales } from "../../b19/login";
import { expectMarked, markedTexts } from "../marked";
import { test } from "../member";
import { fullCard, openSponsors, recommendedCard, typeOfHelp } from "../page";
import { other } from "../texts";

// B-209: only the campaign with a text in the other language has a lang, and it stays correct after each change of the
// type of help. On /en, the Malay text has lang ms and the English text has no lang.
for (const locale of locales) {
  test(`/${locale}/sponsors: only the text in the other language has a lang after each type of help`, async ({ page, campaigns }) => {
    const lang = other[locale];
    const all = [campaigns.en, campaigns.enTranslated, campaigns.ms, campaigns.msTranslated];
    const original = campaigns[lang];
    await openSponsors(page, locale);
    for (const cause of ["", "food", "rescue", "sterilisation", "rescue", "food", ""]) {
      await typeOfHelp(page, locale).selectOption(cause);
      const shown = all.filter((campaign) => cause === "" || campaign.cause === cause);
      for (const { id, text } of shown) {
        await expect(fullCard(page, id)).toHaveCount(1);
        await expect(recommendedCard(page, locale, text[locale].name)).toHaveCount(cause ? 1 : 0);
      }
      const marked = shown.includes(original) ? [original] : [];
      await expectMarked(page, locale, markedTexts(lang, locale, cause ? marked : [], marked));
    }
  });
}

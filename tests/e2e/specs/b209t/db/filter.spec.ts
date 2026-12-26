import { expect } from "@playwright/test";

import { locales } from "../../b19/login";
import { expectMarked, markedTexts } from "../marked";
import { test } from "../member";
import { expectCampaign, openSponsors, typeOfHelp } from "../page";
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
      for (const campaign of shown) await expectCampaign(page, locale, campaign, cause !== "");
      const marked = shown.includes(original) ? [original] : [];
      await expectMarked(page, locale, markedTexts(lang, locale, cause ? marked : [], marked));
    }
  });
}

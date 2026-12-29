import { logInDonor } from "../../donate/b119/account";
import { expectFits, expectNames, expectOnlyLangs, views, type Row } from "../lists";
import { donateTo, picture } from "../steps";
import { test } from "../test";

// B-212, criterion 4: a demo campaign and a translated campaign have no lang. This was true before the change.
for (const { locale, width } of views) {
  test(`/${locale} at ${width}: a demo name and a translated name have no lang in the two lists`, async ({ page, made, donor }) => {
    const campaigns = [made.milo, made.englishTranslated, made.malayTranslated];
    const rows = campaigns.map(({ name }): Row => [name[locale], null]);
    await page.setViewportSize({ width, height: 900 });
    await logInDonor(page, donor, locale);
    await donateTo(page, locale, campaigns);
    await page.goto(`/${locale}/my-animals`);
    await expectNames(page, locale, "animals", rows);
    await expectNames(page, locale, "donations", rows.toReversed());
    await expectOnlyLangs(page, []);
    await expectFits(page);
    await picture(page, locale === "ms" ? "k4" : "k4-en");
  });
}

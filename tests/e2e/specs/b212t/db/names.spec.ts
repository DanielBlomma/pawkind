import { axeInEachTheme } from "../../b62/axe";
import { logInDonor } from "../../donate/b119/account";
import { expectNames, expectOnlyLangs, views, type Row } from "../lists";
import { donateTo, expectFits, picture } from "../steps";
import { test } from "../test";

// B-212, criteria 1 and 2 (/ms) and 3 (/en): a name in the other language than the page has the lang of its text.
// The donor has two donations to that campaign. A name in the language of the page has no lang.
for (const { locale, width } of views) {
  test(`/${locale} at ${width}: only the name in the other language has a lang in the two lists`, async ({ page, made, donor }) => {
    test.setTimeout(90_000);
    const { english, malay, milo } = made;
    const [own, other, lang] = locale === "ms" ? [malay, english, "en" as const] : [english, malay, "ms" as const];
    const [otherRow, ownRow, miloRow]: Row[] = [[other.name[locale], lang], [own.name[locale], null], [milo.name[locale], null]];
    await page.setViewportSize({ width, height: 900 });
    await logInDonor(page, donor, locale);
    await donateTo(page, locale, [other, milo, own, other]);
    await page.goto(`/${locale}/my-animals`);
    const check = async () => {
      // The animals are in the creation sequence: Milo, the English campaign, the Malay campaign.
      await expectNames(page, locale, "animals", [miloRow, ...(locale === "ms" ? [otherRow, ownRow] : [ownRow, otherRow])]);
      // The donations are newest first.
      await expectNames(page, locale, "donations", [otherRow, ownRow, miloRow, otherRow]);
      await expectOnlyLangs(page, Array(3).fill(other.name[locale]));
    };
    await check();
    await page.reload();
    await check();
    await expectFits(page);
    if (locale === "ms") {
      await picture(page, "k1", "animals");
      await picture(page, "k2", "donations");
    } else await picture(page, "k3");
    await axeInEachTheme(page);
  });
}

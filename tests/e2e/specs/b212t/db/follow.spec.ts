import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { logInDonor } from "../../donate/b119/account";
import { expectNames, expectOnlyLangs, section } from "../lists";
import { follow, picture } from "../steps";
import { test } from "../test";

// B-212: a donor who only follows the campaigns, and who changes the language of the page with the link in the header.
for (const width of [1280, 390]) {
  test(`at ${width}: the names of followed campaigns have the correct lang, also after a change of the language`, async ({ page, made, donor }) => {
    const [english, malay] = [made.english.name.en, made.malay.name.ms];
    await page.setViewportSize({ width, height: 900 });
    await logInDonor(page, donor, "ms");
    await follow(page, made.malay);
    await follow(page, made.english);
    await page.goto("/ms/my-animals");
    const check = async (locale: "en" | "ms") => {
      await expectNames(page, locale, "animals", [[english, locale === "ms" ? "en" : null], [malay, locale === "en" ? "ms" : null]]);
      await expectOnlyLangs(page, [locale === "ms" ? english : malay]);
      await expect(section(page, "animals").getByText(texts[locale].Donor.following)).toHaveCount(2);
      await expect(section(page, "donations")).toHaveCount(0);
    };
    await check("ms");
    await picture(page, "follow");
    const header = page.getByRole("navigation", { name: texts.ms.Header.language });
    await header.getByRole("link", { name: "English" }).click();
    await expect(page).toHaveURL("/en/my-animals");
    await check("en");
    await page.goBack();
    await expect(page).toHaveURL("/ms/my-animals");
    await check("ms");
  });
}

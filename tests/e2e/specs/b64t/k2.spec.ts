import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { makeMember } from "../b19/accounts";
import { locales, logIn, texts } from "../b19/login";
import { checkPage, picture, widths } from "../b19t/steps";
import { axeInEachTheme } from "../b62/axe";
import { draftPreview } from "./flow";
import { expectIntro } from "./intro";

/** The update preview intro before the change (8ef4ff7), as literal text. */
const oldUpdateIntro = {
  en: "Donors will see the update like this on the campaign page. Nobody sees it before you approve and publish it.",
  ms: "Penderma akan melihat berita ini seperti ini di halaman kempen. Tiada sesiapa melihatnya sebelum anda meluluskan dan menerbitkannya.",
};

/** B-64 K2: an approved shelter keeps the old preview intro, and its update preview does not change. */
for (const width of widths) for (const locale of locales) {
  test(`${locale}, ${width}: the preview intros of an approved shelter`, async ({ page }) => {
    const t = texts[locale];
    const main = page.getByRole("main");
    await page.setViewportSize({ width, height: 900 });
    await logIn(page, makeMember("selangor-stray-care"), locale);
    await draftPreview(page, locale);
    await expectIntro(page, locale, false);
    await checkPage(page);
    await axeInEachTheme(page);
    await page.getByRole("banner").getByRole("combobox").selectOption({ index: 0 });
    await picture(page, locale === "en" ? `k2-${width}` : `k2-ms-${width}`);

    await page.goto(`/${locale}/shelters`);
    await main.getByRole("link", { name: t.Shelter.writeUpdate }).first().click();
    await main.getByLabel(t.Update.textLabel).fill(`Update (${locale}).`);
    await main.getByRole("button", { name: t.Update.preview }).click();
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.Update.previewTitle);
    await expect(main.getByText(oldUpdateIntro[locale], { exact: true })).toBeVisible();
  });
}

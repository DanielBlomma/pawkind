import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { makeMember } from "../b19/accounts";
import { locales, logIn, texts } from "../b19/login";

/** The update preview intro before the change (8ef4ff7), as literal text. */
const oldUpdateIntro = {
  en: "Donors will see the update like this on the campaign page. Nobody sees it before you approve and publish it.",
  ms: "Penderma akan melihat berita ini seperti ini di halaman kempen. Tiada sesiapa melihatnya sebelum anda meluluskan dan menerbitkannya.",
};

/** B-64 K2: the update preview of an approved seed shelter does not change. */
for (const locale of locales) {
  test(`${locale}: the update preview intro of an approved shelter`, async ({ page }) => {
    const t = texts[locale];
    const main = page.getByRole("main");
    await logIn(page, makeMember("selangor-stray-care"), locale);
    await main.getByRole("link", { name: t.Shelter.writeUpdate }).first().click();
    await main.getByLabel(t.Update.textLabel).fill(`Update (${locale}).`);
    await main.getByRole("button", { name: t.Update.preview }).click();
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.Update.previewTitle);
    await expect(main.getByText(oldUpdateIntro[locale], { exact: true })).toBeVisible();
  });
}

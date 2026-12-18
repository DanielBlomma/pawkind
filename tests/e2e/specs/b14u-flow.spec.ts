import { expect, test } from "@playwright/test";

import { noConsoleErrors, photo } from "./b12t";
import { card } from "./b14";
import { expectUpdate, locales, milo, texts, today } from "./b14u";

// B-14 K1 K2: the shelter writes, previews, approves and publishes an update. The campaign page shows it with its date.
for (const locale of locales) {
  test(`${locale}: Write update -> preview -> Approve and publish shows the update first on the campaign page`, async ({ page, context }) => {
    const check = noConsoleErrors(page);
    const t = texts[locale].Update;
    const main = page.getByRole("main");
    const text = `Milo is well (${locale}).`;
    await page.goto(`/${locale}/shelters/demo`);
    await card(page, milo.name[locale]).getByRole("link", { name: texts[locale].Shelter.writeUpdate }).click();
    await expect(page).toHaveURL(`/${locale}${milo.update}`);
    await main.getByLabel(t.textLabel).fill(text);
    await main.getByLabel(t.photoLabel).setInputFiles(await photo(page));
    await main.getByRole("button", { name: t.preview }).click();
    await expect(main.locator("li time")).toHaveText(today(locale));
    await expect(main.getByRole("img", { name: texts[locale].Campaign.updatePhotoAlt })).toBeVisible();
    await main.getByRole("button", { name: t.publish }).click();
    await expect(page).toHaveURL(`/${locale}/campaigns/${milo.id}#updates`);
    await expectUpdate(page, locale, text);
    await page.reload();
    await expectUpdate(page, locale, text);
    const other = await context.newPage();
    await other.goto(`/${locale}/campaigns/${milo.id}`);
    await expect(other.locator("main .campaign-updates")).toBeVisible();
    await expect(other.getByRole("main").getByText(text)).toHaveCount(0);
    check();
  });
}

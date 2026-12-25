import { expect, test } from "@playwright/test";

import { noConsoleErrors, photo } from "./b12t";
import { card } from "./b14";
import { expectUpdate, locales, milo, texts, today } from "./b14u";
import { sendUpdate } from "./b14u-send";

// B-14 K1 K2, B-181: write, preview and send an update. After the demo moderator publishes it, the campaign page
// shows it with its date, also in a new tab of the browser, but never in another browser.
for (const locale of locales) {
  test(`${locale}: Write update -> preview -> send -> published shows the update first on the campaign page`, async ({ page, context, browser }) => {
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
    await sendUpdate(page, locale);
    await expectUpdate(page, locale, text);
    await page.reload();
    await expectUpdate(page, locale, text);
    const tab = await context.newPage();
    await tab.goto(`/${locale}/campaigns/${milo.id}`);
    await expectUpdate(tab, locale, text);
    const other = await (await browser.newContext()).newPage();
    await other.goto(`/${locale}/campaigns/${milo.id}`);
    await expect(other.locator("main .campaign-updates")).toBeVisible();
    await expect(other.getByRole("main").getByText(text)).toHaveCount(0);
    await other.context().close();
    check();
  });
}

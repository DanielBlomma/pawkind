import { expect, test } from "@playwright/test";

import { card } from "./b14";
import { locales, main, milo, noConsoleErrors, proof, texts, today, updateWith } from "./b14t";
import { edgePhoto } from "./b14t-photo";

// B-14 K1: write, preview, approve and publish an update. The keyboard types and pushes.
for (const locale of locales) {
  test(`${locale}: write, preview, approve and publish by keyboard`, async ({ page }) => {
    const check = noConsoleErrors(page);
    const t = texts[locale].Update;
    const m = main(page);
    const text = `Milo is well (${locale}).`;
    await page.goto(`/${locale}/shelters`);
    await card(page, milo.name[locale]).getByRole("link", { name: texts[locale].Shelter.writeUpdate }).click();
    await m.getByLabel(t.textLabel).focus();
    await page.keyboard.type(text);
    await page.keyboard.press("Tab");
    await expect(m.getByLabel(t.photoLabel)).toBeFocused();
    await m.getByLabel(t.photoLabel).setInputFiles(await edgePhoto(page));
    await expect(m.getByText(/edges\.png/)).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(m.getByRole("button", { name: t.preview })).toBeFocused();
    await page.keyboard.press("Enter");
    const h1 = m.getByRole("heading", { level: 1 });
    await expect(h1).toHaveText(t.previewTitle);
    await expect(h1).toBeFocused();
    await expect(m.getByText(t.previewIntro)).toBeVisible();
    const preview = updateWith(page, text);
    await expect(preview.locator("time")).toHaveText(today(locale));
    await expect(preview.getByRole("img", { name: texts[locale].Campaign.updatePhotoAlt })).toBeVisible();
    await proof(page, locale === "en" ? "k1" : "k1-ms");
    await page.keyboard.press("Tab");
    await expect(m.getByRole("button", { name: t.publish })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(`/${locale}/campaigns/${milo.id}#updates`);
    await expect(updateWith(page, text)).toHaveCount(1);
    check();
  });
}

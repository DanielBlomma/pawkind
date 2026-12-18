import { expect, test } from "@playwright/test";

import { card } from "./b14";
import { locales, main, milo, proof, stored, texts, toPreview } from "./b14t";

// B-14 K4: an update that the shelter does not approve and publish never shows on the campaign page.
for (const locale of locales) {
  test(`${locale}: Back, a reload, Change and Cancel, and a direct visit leave the preview without a publish`, async ({ page }) => {
    const t = texts[locale].Update;
    const field = main(page).getByLabel(t.textLabel);
    const preview = main(page).getByRole("button", { name: t.preview });
    await page.goto(`/${locale}/shelters/demo`);
    await card(page, milo.name[locale]).getByRole("link", { name: texts[locale].Shelter.writeUpdate }).click();
    await field.fill("Exit by Back");
    await preview.click();
    await page.goBack();
    await expect(page).toHaveURL(`/${locale}/shelters/demo`);
    await toPreview(page, locale, "Exit by reload");
    await page.reload();
    await expect(field).toHaveValue("");
    await field.fill("Exit by Cancel");
    await preview.click();
    await main(page).getByRole("button", { name: t.change }).click();
    await main(page).getByRole("link", { name: t.cancel }).click();
    await expect(page).toHaveURL(`/${locale}/shelters/demo`);
    await toPreview(page, locale, "Exit by visit");
    await page.goto(`/${locale}/campaigns/${milo.id}`);
    await expect(page.locator("main .campaign-updates > li").first()).toBeVisible();
    for (const text of ["Exit by Back", "Exit by reload", "Exit by Cancel", "Exit by visit"]) {
      await expect(main(page).getByText(text), text).toHaveCount(0);
    }
    expect(await stored(page)).toBeNull();
    await proof(page, locale === "en" ? "k4" : "k4-ms");
  });
}

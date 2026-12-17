import { expect, test } from "@playwright/test";

import { locales, main, milo, publish, texts, updateWith } from "./b14t";

// B-14 K1: the text has a maximum of 1,000 characters. An empty text or only spaces gives an error and no preview.
const max = `${"Milo is well. ".repeat(80).slice(0, 999)}!`;

for (const locale of locales) {
  test(`${locale}: 1,000 characters publish in full, the 1,001st is refused, and only spaces give an error`, async ({ page }) => {
    const t = texts[locale].Update;
    const field = main(page).getByLabel(t.textLabel);
    await page.goto(`/${locale}${milo.update}`);
    await expect(field).toHaveAccessibleDescription(t.textHint.replace("{max, number}", "1,000"));
    await field.focus();
    await page.keyboard.insertText(" \n  ");
    await main(page).getByRole("button", { name: t.preview }).click();
    await expect(main(page).getByRole("alert").getByRole("link")).toHaveText([t.textRequired]);
    await expect(main(page).getByRole("heading", { level: 1 })).toHaveText(t.title);
    await field.fill("");
    await page.keyboard.insertText(max);
    await page.keyboard.insertText("X");
    expect(await field.inputValue()).toBe(max);
    await main(page).getByRole("button", { name: t.preview }).click();
    await expect(main(page).getByRole("heading", { level: 1 })).toHaveText(t.previewTitle);
    await expect(updateWith(page, max)).toHaveCount(1);
    await publish(page, locale);
    expect(await updateWith(page, max).locator("p").textContent()).toBe(max);
  });
}

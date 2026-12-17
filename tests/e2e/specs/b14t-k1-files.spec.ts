import { expect, test } from "@playwright/test";

import { locales, main, milo, noConsoleErrors, publish, stored, texts, toPreview, updateWith } from "./b14t";

// B-14 K1: a file that is not a photo, or a broken photo, gives an error. The update then has no photo and no broken image.
const files = [
  { name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("Not a photo") },
  { name: "broken.png", mimeType: "image/png", buffer: Buffer.from("89504e470d0a1a0a0000deadbeef", "hex") },
];

for (const locale of locales) {
  test(`${locale}: a text file and a broken PNG show the photo error, and the update has no photo`, async ({ page }) => {
    const check = noConsoleErrors(page);
    const t = texts[locale];
    const text = `No photo (${locale})`;
    const input = main(page).getByLabel(t.Update.photoLabel);
    await page.goto(`/${locale}${milo.update}`);
    for (const file of files) {
      await input.setInputFiles(file);
      await expect(input, file.name).toHaveAccessibleDescription(new RegExp(t.NewCampaign.errors.photoType));
    }
    await main(page).getByLabel(t.Update.textLabel).fill(text);
    await main(page).getByRole("button", { name: t.Update.preview }).click();
    await expect(updateWith(page, text)).toHaveCount(1);
    await expect(updateWith(page, text).locator("img")).toHaveCount(0);
    await publish(page, locale);
    await expect(updateWith(page, text)).toHaveCount(1);
    await expect(updateWith(page, text).locator("img")).toHaveCount(0);
    check();
  });

  test(`${locale}: a double click on Approve and publish publishes one update`, async ({ page }) => {
    const text = `One click (${locale})`;
    await toPreview(page, locale, text);
    await main(page).getByRole("button", { name: texts[locale].Update.publish }).dblclick();
    await expect(page).toHaveURL(/#updates$/);
    await expect(updateWith(page, text)).toHaveCount(1);
    expect(JSON.parse((await stored(page))!)).toHaveLength(1);
  });
}

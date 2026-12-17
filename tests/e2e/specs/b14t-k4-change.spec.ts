import { expect, test } from "@playwright/test";

import { locales, main, publish, stored, texts, toPreview, updateWith } from "./b14t";

// B-14 K4: the preview that the shelter changed is never published. Only the text of the last preview is.
for (const locale of locales) {
  test(`${locale}: after Change, only the changed text is published`, async ({ page }) => {
    const t = texts[locale].Update;
    await toPreview(page, locale, "Old text");
    await main(page).getByRole("button", { name: t.change }).click();
    await main(page).getByLabel(t.textLabel).fill("New text");
    await main(page).getByRole("button", { name: t.preview }).click();
    await expect(updateWith(page, "New text")).toHaveCount(1);
    await publish(page, locale);
    await expect(updateWith(page, "New text")).toHaveCount(1);
    await expect(main(page).getByText("Old text")).toHaveCount(0);
    expect(JSON.parse((await stored(page))!)).toHaveLength(1);
  });
}

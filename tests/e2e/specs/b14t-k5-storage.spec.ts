import { expect, test } from "@playwright/test";

import { locales, main, publish, stored, texts, toPreview, updateWith } from "./b14t";
import { axeEachTheme } from "./b14t-axe";

// B-14 K1 K5: when the tab storage is full, Approve and publish shows a clear error. A retry publishes one update.
for (const locale of locales) {
  test(`${locale}: full storage shows the publish error, and a retry keeps the earlier update with no copy`, async ({ page }) => {
    const t = texts[locale].Update;
    await toPreview(page, locale, "Kept update");
    await publish(page, locale);
    await toPreview(page, locale, "Retry update", true);
    await page.evaluate(() => {
      let i = 0;
      for (const size of [1 << 20, 1 << 10, 16]) {
        try {
          for (;;) sessionStorage.setItem(`fill-${i++}`, "x".repeat(size));
        } catch {
          // The storage is full for this size. Try a smaller size.
        }
      }
    });
    await main(page).getByRole("button", { name: t.publish }).click();
    const error = main(page).getByText(t.publishError);
    await expect(error).toBeVisible();
    await expect(main(page).getByRole("heading", { level: 1 })).toHaveText(t.previewTitle);
    await axeEachTheme(page, [error, main(page).getByRole("button", { name: t.publish })]);
    await page.evaluate(() => Object.keys(sessionStorage).forEach((k) => k.startsWith("fill-") && sessionStorage.removeItem(k)));
    await publish(page, locale);
    await expect(updateWith(page, "Kept update")).toHaveCount(1);
    await expect(updateWith(page, "Retry update")).toHaveCount(1);
    await expect(updateWith(page, "Retry update").getByRole("img")).toBeVisible();
    expect(JSON.parse((await stored(page))!)).toHaveLength(2);
  });
}

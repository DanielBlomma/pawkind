import { expect, test } from "@playwright/test";

import { locales, noConsoleErrors, photo, stepText, texts } from "./b12t";
import { choose, tabTo } from "./b12t-keys";
import { proof } from "./b12t-proof";

// B-12 K4: the keyboard and the native file dialog, no drag and drop. The preview shows all of a 300×400 photo.
for (const locale of locales) {
  test(`${locale}: K4 the photo step works with the keyboard only, and the preview shows the full photo`, async ({ page }) => {
    const done = noConsoleErrors(page);
    const t = texts[locale].NewCampaign;
    const main = page.getByRole("main");
    await page.goto(`/${locale}/shelters`);
    await tabTo(page, main.getByRole("link", { name: t.title }));
    await page.keyboard.press("Enter");
    await choose(page, main.getByLabel(t.photoLabel), await photo(page));
    const preview = main.getByRole("img", { name: t.photoPreview });
    await expect.poll(() => preview.evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth)).toBe(300);
    const box = (await preview.boundingBox())!;
    expect(box.height / box.width).toBeCloseTo(400 / 300, 2);
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
    expect(await preview.evaluate((e) => getComputedStyle(e).objectFit)).not.toBe("cover");
    await proof(page, locale === "en" ? "k4" : "k4-ms");
    await tabTo(page, main.getByRole("button", { name: t.continue }));
    await page.keyboard.press("Enter");
    await expect(main.getByRole("heading", { level: 1 })).toContainText(stepText(locale, 2));
    done();
  });
}

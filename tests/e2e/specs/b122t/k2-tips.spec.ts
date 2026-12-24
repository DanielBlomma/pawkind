import { expect } from "@playwright/test";

import { locales, texts } from "../b12t";
import { proof } from "../b12t-proof";
import { test } from "../consoleErrors";
import { acceptPhoto, select, toEditor } from "./flow";
import { expectAdviceOnly, expectSeen, tablePhoto, tipsRegion } from "./see";
import { approved, photos, verbs } from "./tips";

// K2: for three photos of docs/photo-tips.md, the tips are the approved short texts, each starts with what to do.
for (const locale of locales) {
  for (const { file, species, fix } of photos) {
    test(`${locale}: K2 the tips for ${file} say what to do, short, with no score`, async ({ page }) => {
      const t = texts[locale];
      await page.goto(`/${locale}/shelters/new`);
      await select(page, locale, tablePhoto(file));
      const src = await acceptPhoto(page, locale);
      await toEditor(page, locale, "Bobo", species);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      const region = tipsRegion(page, locale);
      const photo = region.getByRole("img", { name: t.NewCampaign.photoAlt.replace("{animal}", "Bobo") });
      await expectSeen(photo);
      await expect(photo).toHaveAttribute("src", src!);
      expect(await photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(640);
      await expectSeen(region.getByText(t.DraftEditor.suggestion, { exact: true }));
      const items = region.getByRole("listitem");
      await expect(items).toHaveText(approved[locale]);
      for (const [i, text] of (await items.allInnerTexts()).entries()) {
        await expectSeen(items.nth(i));
        expect(text.startsWith(`${verbs[locale][i]} `)).toBe(true);
        expect(text.length).toBeLessThanOrEqual(100);
      }
      await expect(items.filter({ hasText: fix[locale] })).toHaveCount(1);
      await expectAdviceOnly(region);
      const name = file.slice(0, 2);
      await proof(page, locale === "en" && name === "p5" ? "k2" : `k2-${locale}-${name}`);
    });
  }
}

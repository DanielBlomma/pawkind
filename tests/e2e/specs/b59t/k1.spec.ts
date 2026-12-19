import { expect } from "@playwright/test";

import { causeValues } from "../../../../apps/web/lib/campaigns";
import { proof } from "../b12t-proof";
import { locales } from "../b7/steps";
import { messages } from "../campaignText";
import { test } from "../consoleErrors";

// K1 (B-59): one native chip "All" and one for each type of help, each 44x44 CSS px or more.
for (const locale of locales) {
  for (const width of [1280, 390, 320]) {
    test(`K1 /${locale} at ${width} px has 5 native chips of 44x44 or more`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}`);
      const text = messages(locale);
      const chips = page.getByRole("group", { name: text.Browse.causeLabel }).getByRole("button");
      const names = [text.Browse.allChip, ...causeValues.map((cause) => text.Causes[cause])];
      await expect(chips).toHaveCount(names.length);
      for (const [index, name] of names.entries()) {
        const chip = chips.nth(index);
        await expect(chip).toHaveAccessibleName(name);
        await expect(chip).toBeVisible();
        expect(await chip.evaluate((element) => [element.tagName, element.getAttribute("type")])).toEqual(["BUTTON", "button"]);
        const box = await chip.boundingBox();
        expect(box!.width, name).toBeGreaterThanOrEqual(44);
        expect(box!.height, name).toBeGreaterThanOrEqual(44);
      }
      if (locale === "en" && width === 1280) await proof(page, "k1");
    });
  }
}

import { expect } from "@playwright/test";

import { locales, texts } from "../b19/login";
import { test } from "../consoleErrors";
import { widths } from "./demo";
import { shot } from "./shots";

// The real queue last: its picture is the proof.
const paths = ["moderation/shelters/paws-haven-kl", "moderation/campaigns/milo-vaccines", "moderation"];

/** B-118 criterion 4 (true before B-118): a visitor without login cannot open the real queue. */
for (const locale of locales) {
  const m = texts[locale].Moderation;
  test(`k4 ${locale}: a visitor without login cannot open the real queue`, async ({ page }) => {
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of paths) {
        await page.goto(`/${locale}/${path}`);
        await expect(page.getByRole("main").getByText(m.loginNeeded)).toBeVisible();
        await expect(page.locator("main h2, main h3, main li, main textarea, main ol")).toHaveCount(0);
        await expect(page.getByRole("main").getByRole("button")).toHaveCount(0);
      }
      await shot(page, "k4-refused", locale);
    }
  });
}

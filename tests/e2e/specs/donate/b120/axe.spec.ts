import { expect } from "@playwright/test";

import { seriousAxeTargets } from "../../axeSteps";
import { test } from "../../consoleErrors";
import { setTheme, themes } from "../../themes";

const card = { en: "Simulated card", ms: "Kad simulasi" };
const qr = { en: /^Demo QR code for RM\s20 to /, ms: /^Kod QR demo untuk RM\s20 kepada / };

// B-120: the payment step with each method has no critical or serious axe issue, in each theme, at 1280 and 390.
for (const locale of ["en", "ms"] as const) {
  for (const width of [1280, 390]) {
    for (const method of ["duitnow_qr", "card"] as const) {
      test(`/${locale} at ${width} the payment step with ${method} passes axe in each theme`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
        const radio = page.getByRole("radio", { name: card[locale] });
        await expect(radio).toBeEnabled();
        if (method === "card") await radio.check();
        await expect(page.getByRole("img", { name: qr[locale] })).toHaveCount(method === "card" ? 0 : 1);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        for (const theme of themes) {
          await setTheme(page, theme);
          expect(await seriousAxeTargets(page), `theme ${theme}`).toEqual([]);
        }
      });
    }
  }
}

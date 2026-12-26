import { expect } from "@playwright/test";

import { locales } from "../b12t";
import { press } from "../b144t/keys";
import { shots, writeShots } from "../b144t/shots";
import { test } from "../consoleErrors";
import { readDemo } from "../demoStore";
import { expectAccepted, typeForGroup } from "./k2";

for (const width of [1280, 390]) {
  for (const locale of locales) {
    for (const push of ["click", "Enter"]) {
      test(`${locale} ${width}: K2 a new group soon after the last key, and one ${push} accepts a text`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        const s = await typeForGroup(page, locale);
        test.info().annotations.push({ type: "ms after the last key", description: String(s.ms) });
        await expect(s.items.getByText(s.words.template)).toHaveCount(2);
        const pictures = await shots({ page }, s.panel);
        await page.setViewportSize({ width, height: 900 });

        if (push === "click") await s.use.click();
        else await press(page, s.use, "Enter");
        await expectAccepted(page, locale, s, s.group[0]);
        expect((await readDemo(page)).campaigns).toMatchObject([{ parts: { story: s.group[0] } }]);
        const back = s.panel.getByRole("button", { name: s.words.back });
        await back.click();
        await expectAccepted(page, locale, s, s.own);
        await expect(back).toHaveCount(0);
        expect((await readDemo(page)).campaigns).toMatchObject([{ parts: { story: s.own } }]);
        if (push === "click") writeShots(locale === "en" ? "k2" : "k2-ms", pictures, width);
      });
    }
  }
}

import { expect } from "@playwright/test";

import { locales } from "../b12t";
import { proof } from "../b12t-proof";
import { test } from "../consoleErrors";
import { readDemo } from "../demoStore";
import { editor, toStep3 } from "./editor";
import { savesAndReloads } from "./reloads";

for (const width of [1280, 390]) {
  for (const locale of locales) {
    test(`${locale} ${width}: K3 the demo draft saves automatically, and a reload keeps the text`, async ({ page }) => {
      const { field } = editor(page, locale);
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}/shelters/new`);
      await toStep3(page, locale);
      const text = await savesAndReloads(page, locale);
      const { campaigns } = await readDemo(page);
      expect(campaigns).toMatchObject([{ status: "draft", locale, parts: { story: text } }]);
      await field("story").scrollIntoViewIfNeeded();
      await proof(page, locale === "en" ? "k3" : "k3-ms", [width]);
    });
  }
}

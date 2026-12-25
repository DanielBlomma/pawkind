import { expect } from "@playwright/test";

import { locales } from "../b12t";
import { proof } from "../b12t-proof";
import { test } from "../consoleErrors";
import { readDemo } from "../demoStore";
import { editor, toStep3 } from "./editor";
import { expectSaved } from "./saved";
import { panelOf, typesAndAccepts } from "./suggestions";

for (const width of [1280, 390]) {
  for (const locale of locales) {
    test(`${locale} ${width}: K2 the demo shows template suggestions after the typing, and one push accepts one`, async ({ page }) => {
      const { field } = editor(page, locale);
      const { t, panel } = panelOf(page, locale);
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}/shelters/new`);
      await toStep3(page, locale);
      const { own, text } = await typesAndAccepts(page, locale, async () => {
        const [story, box] = [(await field("story").boundingBox())!, (await panel.boundingBox())!];
        if (width === 1280) expect([box.x >= story.x + story.width, box.y < story.y + story.height]).toEqual([true, true]);
        else expect(box.y).toBeGreaterThanOrEqual(story.y + story.height);
        await expect(panel.getByText(t.template)).toHaveCount(2);
        await proof(page, locale === "en" ? "k2" : "k2-ms", [width]);
      });
      await expectSaved(page, locale);
      expect((await readDemo(page)).campaigns).toMatchObject([{ parts: { story: text } }]);
      await panel.getByRole("button", { name: t.back }).click();
      await expect(field("story")).toHaveValue(own);
    });
  }
}

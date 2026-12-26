import { expect } from "@playwright/test";

import { locales } from "../b12t";
import { shots, writeShots } from "../b144t/shots";
import { saveStatus } from "../b180/saved";
import { test } from "../consoleErrors";
import { readDemo } from "../demoStore";
import { openDemo } from "./draft";
import { expectTold, recordStatus } from "./status";
import { retype, words } from "./words";

for (const width of [1280, 390]) {
  for (const locale of locales) {
    test(`${locale} ${width}: K3 Saving, then Saved with the text in the store; a reload keeps the text`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const { t, field, preview } = await openDemo(page, locale);
      const { saving, saved } = t.DraftEditor.saveStatus;
      const [first, last] = [words[locale].story, `${words[locale].story} 2`];
      await recordStatus(page);
      await field("story").fill(first);
      const [, { stored }] = await expectTold(page, [saving, saved]);
      expect(JSON.parse(stored).campaigns).toMatchObject([{ status: "draft", locale, parts: { story: first } }]);
      const pictures = await shots({ page }, saveStatus(page));
      await page.setViewportSize({ width, height: 900 });
      await page.reload();
      await expect(field("story")).toHaveValue(first);

      // A reload just after the last key: the pause of the save does not end.
      await retype(field("story"), last);
      await page.reload();
      await expect(field("story")).toHaveValue(last);
      await expect(preview.getByText(last, { exact: true })).toBeVisible();
      await expect.poll(async () => (await readDemo(page)).campaigns[0].parts?.story).toBe(last);
      writeShots(locale === "en" ? "k3" : "k3-ms", pictures, width);
    });
  }
}

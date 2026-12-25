import { expect } from "@playwright/test";

import { shot } from "../b139t/shots";
import { locales } from "../b19/login";
import { test } from "../consoleErrors";
import { scrollWidth } from "../sponsorDashboardSteps";
import { expectOnPage, factsOf } from "./facts";
import { expectFile } from "./file";
import { milo, openDemo, sizes } from "./kit";
import { push } from "./push";
import { record } from "./record";

// B-143 K1 (tester), demo shelter without login: one mouse click on each button gives one JPEG file of the exact size.
// The FILE has the drawing, the title, the progress, the mark and "Demo", the same as the API and the campaign page.
for (const locale of locales) {
  for (const width of [1280, 390]) {
    test(`k1 demo /${locale} ${width}: one push downloads each image with the facts of the campaign page`, async ({ page }) => {
      await record(page);
      await page.setViewportSize({ width, height: 844 });
      const files: string[] = [];
      page.on("download", (file) => files.push(file.suggestedFilename()));
      const kit = await openDemo(page, locale);
      const facts = await factsOf(page, milo, locale);
      for (const size of sizes) await expectFile(page, await push(page, kit, size, locale), size, facts);
      expect(files).toHaveLength(2);
      await expect(page).toHaveURL(`/${locale}/shelters/demo`);
      expect(await scrollWidth(page)).toBeLessThanOrEqual(0);
      if (locale === "en" && width === 390) await shot(page, "k1", kit);
      await expectOnPage(page, milo, locale, facts);
    });
  }
}

import { expect } from "@playwright/test";

import { locales } from "../b12t";
import { shots, writeShots } from "../b144t/shots";
import { expectSeen } from "../b158t/seen";
import { test } from "../consoleErrors";
import { readDemo } from "../demoStore";
import { saveStatus } from "../b180/saved";
import { expectNoSideScroll, expectPlace, openDemo } from "./draft";
import { typeLive } from "./frames";
import { holdDemo } from "./lock";
import { parts, words } from "./words";

for (const width of [1280, 390]) {
  for (const locale of locales) {
    // K1: no save can end, so the preview comes from the typing alone.
    test(`${locale} ${width}: K1 each key changes the preview of the demo draft, while no save can end`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const e = await openDemo(page, locale);
      const before = await readDemo(page);
      const end = await holdDemo(page);
      await typeLive(page, e, locale);
      for (const part of parts) await expectSeen(e.preview.getByText(words[locale][part], { exact: true }));
      await expect(saveStatus(page)).toHaveText(e.t.DraftEditor.saveStatus.saving);
      expect(await readDemo(page)).toEqual(before);
      const form = (await e.main.locator("form").boundingBox())!;
      await expectPlace(page, form, (await e.preview.boundingBox())!);
      await expectNoSideScroll(page);
      const pictures = await shots({ page }, e.preview);
      await end();
      writeShots(locale === "en" ? "k1" : "k1-ms", pictures, width);
    });
  }
}

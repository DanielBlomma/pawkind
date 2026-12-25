import { expect } from "@playwright/test";

import { expectSeen, tablePhoto } from "../b122t/see";
import { locales, pdf } from "../b12t";
import { test } from "../consoleErrors";
import { expectNoTips, expectPhotoAndTips, openForm, toStep3 } from "./parts";
import { endRead, holdReads } from "./reads";

for (const locale of locales) {
  test(`${locale}: K3 in a fast second select, only the last photo counts, and Continue works`, async ({ page }) => {
    await holdReads(page);
    const parts = await openForm(page, locale);
    const { s } = parts;
    await s.input.setInputFiles(tablePhoto("p4-blur.jpg"));
    await s.input.setInputFiles(tablePhoto("p5-cage.jpg"));
    await endRead(page, 1);
    await expectPhotoAndTips(parts, "p5-cage.jpg");
    const last = await s.preview.getAttribute("src");
    await endRead(page, 0);
    // Time for the late photo to come, if the form uses it.
    await page.waitForTimeout(500);
    await expectPhotoAndTips(parts, "p5-cage.jpg");
    expect(await s.preview.getAttribute("src")).toBe(last);
    await toStep3(parts);
  });

  test(`${locale}: K3 a slow good photo does not replace the note of a later file that is not a photo`, async ({ page }) => {
    await holdReads(page);
    const parts = await openForm(page, locale);
    const { f, s } = parts;
    await s.input.setInputFiles(tablePhoto("p4-blur.jpg"));
    await s.input.setInputFiles(pdf);
    await endRead(page, 0);
    await page.waitForTimeout(500);
    await expectSeen(s.main.locator("form").getByText(f.t.errors.photoType, { exact: true }));
    await expectNoTips(parts);
  });
}

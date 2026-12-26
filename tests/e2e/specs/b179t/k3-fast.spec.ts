import { expect } from "@playwright/test";

import { tablePhoto } from "../b122t/see";
import { locales } from "../b12t";
import { test } from "../consoleErrors";
import { expectReady, startClock } from "./clock";
import { expectPhotoAndTips, openForm, toStep3 } from "./parts";
import { endRead, holdReads } from "./reads";

// The unit test photo-tips-last.test.tsx proves that the end of the earlier read changes nothing.
for (const locale of locales) {
  test(`${locale}: K3 in a fast second select, only the last photo counts, and Continue works`, async ({ page }) => {
    await holdReads(page);
    const parts = await openForm(page, locale);
    const { s } = parts;
    await s.input.setInputFiles(tablePhoto("p4-blur.jpg"));
    await startClock(page, parts);
    await s.input.setInputFiles(tablePhoto("p5-cage.jpg"));
    await endRead(page, 1);
    await expectReady(page, "tips");
    await expectPhotoAndTips(parts, "p5-cage.jpg");
    const last = await s.preview.getAttribute("src");
    await endRead(page, 0);
    await expectPhotoAndTips(parts, "p5-cage.jpg");
    expect(await s.preview.getAttribute("src")).toBe(last);
    await toStep3(parts);
  });
}

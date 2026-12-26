import { expect } from "@playwright/test";

import { tablePhoto } from "../b122t/see";
import { locales } from "../b12t";
import { shots, writeShots } from "../b144t/shots";
import { expectBusy } from "../b179/step1";
import { test } from "../consoleErrors";
import { expectReady, startClock } from "./clock";
import { firstFrame, watchFrame } from "./frame";
import { expectPhotoAndTips, openForm, toStep3 } from "./parts";
import { endRead, holdReads } from "./reads";

for (const locale of locales) {
  test(`${locale}: K3 a new photo replaces the tips at once, and Continue goes to step 3 with no act on the tips`, async ({ page }) => {
    await holdReads(page);
    const parts = await openForm(page, locale);
    const { s } = parts;
    await s.input.setInputFiles(tablePhoto("p4-blur.jpg"));
    await endRead(page, 0);
    await expectPhotoAndTips(parts, "p4-blur.jpg");
    const old = await s.preview.getAttribute("src");
    await watchFrame(page);
    await startClock(page, parts);
    await s.input.setInputFiles(tablePhoto("p5-cage.jpg"));
    expect(await firstFrame(page)).toEqual({ images: 0, tips: 0, live: "" });
    await expectBusy(s);
    await endRead(page, 1);
    await expectReady(page, "tips");
    await expectPhotoAndTips(parts, "p5-cage.jpg");
    expect(await s.preview.getAttribute("src")).not.toBe(old);
    const pictures = await shots(s, s.tips);
    await toStep3(parts);
    writeShots(locale === "en" ? "k3" : "k3-ms", pictures);
  });
}

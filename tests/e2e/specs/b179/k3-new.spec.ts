import { expect } from "@playwright/test";

import { tablePhoto } from "../b122t/see";
import { locales, stepText } from "../b12t";
import { hold, sent } from "../b144t/hold";
import { shots, writeShots } from "../b144t/shots";
import { test } from "../consoleErrors";
import { endRead, holdReads } from "./slow";
import { expectBusy, expectTips, step1 } from "./step1";

for (const locale of locales) {
  test(`${locale}: K3 a new photo replaces the tips at once, and Continue works while the type request is open`, async ({ page }) => {
    const s = step1(page, locale);
    await holdReads(page);
    const routes = await hold(page);
    await page.goto(`/${locale}/shelters/new`);
    await expect(s.live).toHaveText("");
    let [old, busy]: [string | null, Map<number, Buffer>] = [null, new Map()];
    for (const [index, name] of ["p4-blur.jpg", "p5-cage.jpg"].entries()) {
      await s.input.setInputFiles(tablePhoto(name));
      await expectBusy(s);
      if (index === 0) busy = await shots(s, s.busy);
      await endRead(page);
      await expectTips(s, name);
      expect(await s.preview.getAttribute("src")).not.toBe(old);
      old = await s.preview.getAttribute("src");
    }
    const pictures = await shots(s, s.tips);
    await sent(routes, 2);
    await s.next.click();
    await expect(s.main.locator("h1")).toContainText(stepText(locale, 2));
    writeShots(`k2-busy-${locale}`, busy);
    writeShots(locale === "en" ? "k3" : "k3-ms", pictures);
  });
}

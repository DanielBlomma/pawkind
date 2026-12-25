import { expect } from "@playwright/test";

import { tablePhoto } from "../b122t/see";
import { locales, stepText } from "../b12t";
import { proof } from "../b12t-proof";
import { hold, sent } from "../b144t/hold";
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
    let old: string | null = null;
    for (const [index, name] of ["p4-blur.jpg", "p5-cage.jpg"].entries()) {
      await s.input.setInputFiles(tablePhoto(name));
      await expectBusy(s);
      if (index === 0) await proof(page, locale === "en" ? "k2" : "k2-ms");
      await endRead(page);
      await expectTips(s);
      expect(await s.preview.getAttribute("src")).not.toBe(old);
      old = await s.preview.getAttribute("src");
    }
    await proof(page, locale === "en" ? "k3" : "k3-ms");
    await sent(routes, 2);
    await s.next.click();
    await expect(s.main.locator("h1")).toContainText(stepText(locale, 2));
  });
}

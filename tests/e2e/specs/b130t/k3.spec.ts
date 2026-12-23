import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { fitFaults } from "./fit";
import { locales, setLarger, shot, size, title } from "./title";

// K3 (B-130): at 320 and 390 CSS px, in en and ms, with Larger text off and on, the list title fits the page.
for (const width of [320, 390]) {
  test.describe(`at ${width} CSS px`, () => {
    test.use({ viewport: { width, height: 800 } });
    for (const locale of locales) {
      for (const on of [false, true]) {
        test(`K3 /${locale} at ${width} CSS px, Larger text ${on ? "on" : "off"}: the title fits`, async ({ page }) => {
          await setLarger(page, locale, on);
          expect((await size(page, locale)).root).toBe(on ? "20px" : "16px");
          expect(await title(page, locale).evaluate(fitFaults)).toEqual([]);
          if (width === 390 && locale === "ms" && on) await shot(page, locale, "k3-390");
        });
      }
    }
  });
}

test.describe("at 1280 CSS px", () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  test("K3 context /ms at 1280 CSS px, Larger text on: the title fits", async ({ page }) => {
    await setLarger(page, "ms", true);
    expect(await size(page, "ms")).toMatchObject({ root: "20px", font: "70.4px" });
    expect(await title(page, "ms").evaluate(fitFaults)).toEqual([]);
    await shot(page, "ms", "k3-1280");
  });
});

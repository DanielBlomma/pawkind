import { expect } from "@playwright/test";

import { allOn, labels, shellOrder, theme, widths } from "./data";
import { test } from "./fixture";
import { expectFocus, expectVisualOrder } from "./order";
import { shot } from "./page";
import { tab } from "./tab";

for (const viewport of widths) {
  for (const mode of [
    { name: "standard", storage: {} },
    { name: "all settings on", storage: allOn },
  ]) {
    test.describe(`K3 ${viewport.width} CSS px, ${mode.name}`, () => {
      test.use({ viewport });

      for (const locale of ["en", "ms"] as const) {
        test(`/${locale}/settings: each control in a logical order with a visible focus`, async ({ page }) => {
          await page.addInitScript((values) => {
            for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
          }, mode.storage);
          await page.goto(`/${locale}/settings`);
          const expected = [...shellOrder[locale], theme[locale], ...labels[locale]];
          const tag = `${mode.name === "standard" ? "" : "all-on-"}${viewport.width}`;
          const reached = [];
          for (let i = 0; i < expected.length; i++) {
            reached.push(await tab(page));
            if (locale === "en" && i === expected.length - 5) await shot(page, `k3-theme-${tag}`, false);
            if (locale === "en" && i === expected.length - 2) await shot(page, `k3-${tag}`, false);
          }
          expect(reached.map((control) => control.name)).toEqual(expected);
          expectFocus(reached);
          expectVisualOrder(reached);
          // Shift+Tab from the last checkbox goes back through the same controls in reverse.
          const back = [];
          for (let i = expected.length - 2; i >= 0; i--) back.push(await tab(page, "Shift+Tab"));
          expect(back.map((control) => control.name)).toEqual(expected.slice(0, -1).reverse());
          expectFocus(back);
        });
      }
    });
  }
}

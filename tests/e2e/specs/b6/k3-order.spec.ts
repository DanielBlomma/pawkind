import { expect } from "@playwright/test";

import { allOn, labels, shellOrder, theme, widths } from "./data";
import { test } from "./fixture";
import { expectVisualOrder } from "./order";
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
          const reached = [];
          for (let i = 0; i < expected.length; i++) {
            reached.push(await tab(page));
            if (locale === "en" && i === expected.length - 2) {
              await shot(page, `k3-${mode.name === "standard" ? "" : "all-on-"}${viewport.width}`, false);
            }
          }
          expect(reached.map((control) => control.name)).toEqual(expected);
          for (const control of reached) {
            expect(control, control.name).toMatchObject({ outline: true, inView: true });
            expect(control.contrast, `${control.name}: outline contrast`).toBeGreaterThanOrEqual(3);
          }
          expectVisualOrder(reached);
        });
      }
    });
  }
}

import { expect } from "@playwright/test";

import { pages, widths } from "./data";
import { test } from "./fixture";
import { functions } from "./functions";
import { attributes, look, shot } from "./page";

for (const viewport of widths) {
  test.describe(`K6 ${viewport.width} CSS px`, () => {
    test.use({ viewport });

    test("the simplified view keeps each control and text of each page", async ({ page }) => {
      const standard: Record<string, Awaited<ReturnType<typeof functions>>> = {};
      for (const locale of ["en", "ms"]) {
        for (const path of pages) {
          await page.goto(`/${locale}${path}`);
          standard[`/${locale}${path}`] = await functions(page);
        }
      }
      await page.goto("/en/settings");
      await page.getByRole("checkbox", { name: "Simplified view" }).check();
      expect((await attributes(page)).view).toBe("simple");
      expect((await look(page)).menu).toBe("column");
      await shot(page, `k6-${viewport.width}`);
      for (const [path, expected] of Object.entries(standard)) {
        await page.goto(path);
        expect((await attributes(page)).view).toBe("simple");
        expect(await functions(page), path).toEqual(expected);
      }
    });

  });
}

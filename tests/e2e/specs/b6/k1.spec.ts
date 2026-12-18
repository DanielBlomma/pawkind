import { expect } from "@playwright/test";

import { allOnLook, changes, labels, standardLook, widths } from "./data";
import { test } from "./fixture";
import { look, shot } from "./page";

for (const viewport of widths) {
  test.describe(`${viewport.width} CSS px`, () => {
    test.use({ viewport });

    test("K1: each setting changes the page at once and stays after a reload", async ({ page }) => {
      await page.goto("/en/settings");
      expect(await look(page)).toEqual(standardLook);
      let expected: Record<string, unknown> = { ...standardLook };
      for (const [label, change, name] of changes) {
        const checkbox = page.getByRole("checkbox", { name: label });
        await expect(checkbox).not.toBeChecked();
        await checkbox.check();
        // At once: no reload and no wait.
        expected = { ...expected, ...change };
        expect(await look(page), label).toEqual(expected);
        await shot(page, `k1-${name}-${viewport.width}`);
      }

      await page.reload();
      expect(await look(page)).toEqual(allOnLook);
      for (const label of labels.en) await expect(page.getByRole("checkbox", { name: label })).toBeChecked();
      await expect(page.getByRole("banner").getByRole("combobox", { name: "Theme" })).toHaveValue("high-contrast");
      await shot(page, `k1-${viewport.width}`);

      // The settings stay on the other pages too.
      await page.goto("/en/help");
      expect(await look(page)).toEqual(allOnLook);

      await page.goto("/en/settings");
      for (const label of labels.en) await page.getByRole("checkbox", { name: label }).uncheck();
      expect(await look(page)).toEqual(standardLook);
      await page.reload();
      expect(await look(page)).toEqual(standardLook);
      for (const label of labels.en) await expect(page.getByRole("checkbox", { name: label })).not.toBeChecked();
    });
  });
}

import { expect } from "@playwright/test";

import { keys, labels } from "./data";
import { test } from "./fixture";
import { attributes, look } from "./page";

test.describe("K1 edge cases", () => {
  test("an invalid saved value does not break the page, and the settings still work", async ({ page }) => {
    await page.goto("/en/settings");
    for (const value of ["purple", "", "null", "undefined", '{"on":true}', "x".repeat(5000)]) {
      await page.evaluate(
        ([names, saved]) => {
          for (const key of names as string[]) localStorage.setItem(key, saved as string);
        },
        [keys, value] as const,
      );
      await page.reload();
      await expect(page.getByRole("heading", { level: 1, name: "Accessibility settings" })).toBeVisible();
      expect(await attributes(page), value.slice(0, 20)).toEqual({});
      for (const label of labels.en) await expect(page.getByRole("checkbox", { name: label })).not.toBeChecked();
      await expect(page.getByRole("banner").getByRole("combobox", { name: "Theme" })).toHaveValue("default");
      await page.getByRole("checkbox", { name: "Larger text" }).check();
      expect((await look(page)).fontSize, value.slice(0, 20)).toBe("20px");
    }
  });
});

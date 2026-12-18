import { expect } from "@playwright/test";

import { allOnLook, labels } from "./data";
import { test } from "./fixture";
import { look } from "./page";

/** Makes each read and each write of localStorage fail, before the page loads. */
function blockStorage() {
  const blocked = () => {
    throw new DOMException("blocked", "SecurityError");
  };
  Storage.prototype.getItem = blocked;
  Storage.prototype.setItem = blocked;
}

test.describe("K1 edge cases", () => {
  test("a browser that blocks localStorage still gets each setting on the page", async ({ page }) => {
    await page.addInitScript(blockStorage);
    await page.goto("/en/settings");
    for (const label of labels.en) await expect(page.getByRole("checkbox", { name: label })).not.toBeChecked();
    for (const label of labels.en) await page.getByRole("checkbox", { name: label }).check();
    expect(await look(page)).toEqual(allOnLook);
    await expect(page.getByRole("banner").getByRole("combobox", { name: "Theme" })).toHaveValue("high-contrast");
  });
});

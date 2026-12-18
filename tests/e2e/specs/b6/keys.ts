import { expect, type Page } from "@playwright/test";

import { labels } from "./data";
import { attributes } from "./page";

/** Each checkbox, with the keyboard. */
export async function switchEachCheckbox(page: Page) {
  // Each checkbox: Space switches it, and the page changes at once.
  for (const [index, label] of labels.en.entries()) {
    const checkbox = page.getByRole("checkbox", { name: label });
    await checkbox.focus();
    const before = await checkbox.isChecked();
    await page.keyboard.press("Space");
    await expect(checkbox).toBeChecked({ checked: !before });
    const name = ["theme", "textSize", "view", "motion"][index];
    expect(Boolean((await attributes(page))[name]), label).toBe(!before);
    await page.keyboard.press("Space");
    await expect(checkbox).toBeChecked({ checked: before });
  }
}

/** The theme select, with the keyboard. */
export async function changeTheme(page: Page) {
  // The theme select: the arrow keys change the theme.
  const theme = page.getByRole("banner").getByRole("combobox", { name: "Theme" });
  await theme.focus();
  const first = await theme.inputValue();
  await page.keyboard.press(first === "default" ? "ArrowDown" : "ArrowUp");
  await expect(theme).not.toHaveValue(first);
  await expect(page.getByRole("checkbox", { name: "High contrast" })).toBeChecked({ checked: first === "default" });
}

import { expect, type Page } from "@playwright/test";

import { allOnLook, look } from "./look";

/** With all settings on: a language change and a link of the main navigation keep the settings. */
export async function expectSettingsKept(page: Page) {
  // The language is not a setting: the settings stay in the other language.
  await page.getByRole("navigation", { name: "Language" }).getByRole("link", { name: "Bahasa Melayu" }).click();
  await expect(page).toHaveURL("/ms/settings");
  expect(await look(page)).toEqual(allOnLook);
  await expect(page.getByRole("checkbox", { name: "Paparan ringkas" })).toBeChecked();

  // A link of the main navigation keeps the settings.
  await page.getByRole("navigation", { name: "Utama" }).getByRole("link", { name: "Bantuan" }).click();
  await expect(page).toHaveURL("/ms/help");
  expect(await look(page)).toEqual(allOnLook);
  await page.getByRole("navigation", { name: "Utama" }).getByRole("link", { name: "Tetapan" }).click();
  await expect(page).toHaveURL("/ms/settings");
}

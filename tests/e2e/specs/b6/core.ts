import { expect, type Page } from "@playwright/test";

import { attributes, look } from "./page";

/** The theme select in the simplified view. */
export async function useTheme(page: Page) {
  // The theme select.
  const theme = page.getByRole("banner").getByRole("combobox", { name: "Theme" });
  await theme.selectOption("high-contrast");
  expect((await look(page)).background).toBe("rgb(255, 255, 255)");
  await theme.selectOption("default");
  expect((await look(page)).background).toBe("rgb(247, 241, 227)");
}

/** The language switch in the simplified view. */
export async function switchLanguage(page: Page) {
  // The language switch keeps the page and the view.
  await page.getByRole("navigation", { name: "Language" }).getByRole("link", { name: "Bahasa Melayu" }).click();
  await expect(page).toHaveURL("/ms/settings");
  expect((await attributes(page)).view).toBe("simple");
  await page.getByRole("navigation", { name: "Bahasa" }).getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL("/en/settings");
}

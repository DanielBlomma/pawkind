import { expect, type Page } from "@playwright/test";

import { themes, type ThemeName } from "../../../../packages/design-system/src/index";

export const themeNames = Object.keys(themes) as ThemeName[];
export const widths = [1280, 390];

/** "rgb(15, 92, 85)" to "#0F5C55". A colour with transparency is not supported, so the test fails. */
export function hex(colour: string) {
  const parts = colour.match(/[\d.]+/g)!.map(Number);
  expect(parts.length === 3 || parts[3] === 1, `colour with transparency: ${colour}`).toBe(true);
  return `#${parts
    .slice(0, 3)
    .map((part) => part.toString(16).padStart(2, "0"))
    .join("")}`.toUpperCase();
}

/** The tokens of the theme that have this colour. */
export const tokensOf = (theme: ThemeName, colour: string) =>
  Object.entries(themes[theme])
    .filter(([, value]) => value.toUpperCase() === colour)
    .map(([token]) => token);

/** Selects the theme with the theme select in the header, as a user does. */
export async function selectTheme(page: Page, theme: ThemeName) {
  await page.getByRole("banner").getByRole("combobox").selectOption(theme);
  const html = page.locator("html");
  // The default theme is on :root, so the app can remove the attribute for it.
  await (theme === "default" ? expect(html).not.toHaveAttribute("data-theme", /./) : expect(html).toHaveAttribute("data-theme", theme));
}

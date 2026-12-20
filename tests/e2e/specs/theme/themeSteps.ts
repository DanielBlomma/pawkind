import { expect, type Page } from "@playwright/test";

import {
  creamSectionTheme,
  darkSectionTheme,
  discoverColors,
  discoverHighContrast,
  themes,
  type ThemeName,
} from "../../../../packages/design-system/src/index";
import { setTheme } from "../themes";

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

/**
 * The colour sets of a theme. In the default theme, a dark section (pk-dark) uses the dark section colours (B-51) with
 * the extra Discover colours (B-96), and a cream section (pk-cream) the cream colours (B-96). The high-contrast theme
 * has a high-contrast value for each Discover colour.
 */
export const palettes = (theme: ThemeName): Record<string, string>[] =>
  theme === "default"
    ? [themes.default, { ...darkSectionTheme, ...discoverColors }, creamSectionTheme]
    : [{ ...themes[theme], ...discoverHighContrast }];

/** The tokens of the colour set that have this colour. */
export const tokensOf = (palette: Record<string, string>, colour: string) =>
  Object.entries(palette)
    .filter(([, value]) => value.toUpperCase() === colour)
    .map(([token]) => token);

/** Sets the theme as the Theme select of the Settings page does. */
export async function selectTheme(page: Page, theme: ThemeName) {
  await setTheme(page, theme);
  const html = page.locator("html");
  // The default theme is on :root, so the app can remove the attribute for it.
  await (theme === "default" ? expect(html).not.toHaveAttribute("data-theme", /./) : expect(html).toHaveAttribute("data-theme", theme));
}

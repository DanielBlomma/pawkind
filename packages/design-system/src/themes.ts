import type { Theme } from "./colorTokens";
import { creamSectionTheme } from "./themes/creamSection";
import { darkSectionTheme } from "./themes/darkSection";
import { defaultTheme } from "./themes/default";
import { discoverColors } from "./themes/discover";
import { discoverHighContrast } from "./themes/discoverHighContrast";
import { highContrastTheme } from "./themes/highContrast";

export const themeNames = ["default", "high-contrast"] as const;
export type ThemeName = (typeof themeNames)[number];

/** The themes of the app. This is the one source of the colour values. */
export const themes: Record<ThemeName, Theme> = {
  default: defaultTheme,
  "high-contrast": highContrastTheme,
};

/** The colours of a dark section (class pk-dark) in the default theme. It is not a theme that the user selects. */
export { darkSectionTheme };

/** The colours of a cream section (class pk-cream) in the default theme (B-96). */
export { creamSectionTheme };

/** The extra colours of the Discover artifact, and their high-contrast values (B-96). */
export { discoverColors, discoverHighContrast };

import type { Theme } from "./colorTokens";
import { darkSectionTheme } from "./themes/darkSection";
import { defaultTheme } from "./themes/default";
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

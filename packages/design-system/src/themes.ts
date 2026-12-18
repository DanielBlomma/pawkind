import type { Theme } from "./colorTokens";
import { defaultTheme } from "./themes/default";
import { highContrastTheme } from "./themes/highContrast";

export const themeNames = ["default", "high-contrast"] as const;
export type ThemeName = (typeof themeNames)[number];

/** The themes of the app. This is the one source of the colour values. */
export const themes: Record<ThemeName, Theme> = {
  default: defaultTheme,
  "high-contrast": highContrastTheme,
};

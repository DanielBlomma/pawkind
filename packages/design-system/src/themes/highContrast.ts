import type { Theme } from "../colorTokens";

/** A light theme with black ink and borders, for users who select more contrast. */
export const highContrastTheme: Theme = {
  surface: "#FFFFFF",
  surfaceRaised: "#FFFFFF",
  foreground: "#000000",
  foregroundMuted: "#1A1A1A",
  primaryAction: "#00332F",
  onPrimaryAction: "#FFFFFF",
  link: "#00332F",
  accent: "#4D2E00",
  border: "#000000",
  focus: "#7A3300",
  danger: "#8B0000",
  dangerSurface: "#FFFFFF",
  warning: "#4D2E00",
  warningSurface: "#FFFFFF",
  success: "#0A3F1E",
  successSurface: "#FFFFFF",
  info: "#00332F",
  infoSurface: "#FFFFFF",
  disabledSurface: "#E0E0E0",
  disabledForeground: "#262626",
  disabledBorder: "#4D4D4D",
};

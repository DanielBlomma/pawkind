import type { Theme } from "../colorTokens";

/**
 * Daniel's mock (#2550) with the greens of his artifact (B-78, the same as the cream section of Discover): cream
 * surfaces, dark green text, actions and links, and a dark amber accent for text on cream.
 */
export const defaultTheme: Theme = {
  surface: "#F7F1E3",
  surfaceRaised: "#FFFDF8",
  foreground: "#10241B",
  foregroundMuted: "#43574D",
  primaryAction: "#10241B",
  onPrimaryAction: "#FFF8EA",
  link: "#10241B",
  accent: "#8A4B00",
  border: "#6E7468",
  focus: "#A34A00",
  danger: "#B3261E",
  dangerSurface: "#FCEDEB",
  warning: "#7A4A00",
  warningSurface: "#FFF3D6",
  success: "#1E6B3A",
  successSurface: "#E8F4EA",
  info: "#10241B",
  infoSurface: "#E9F1EA",
  disabledSurface: "#ECE6D8",
  disabledForeground: "#555B58",
  disabledBorder: "#7A7F7B",
};

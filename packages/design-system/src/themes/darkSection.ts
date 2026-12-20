import type { Theme } from "../colorTokens";

/**
 * The dark sections of Daniel's artifact (docs/design/artifact, #2824): cream text and a marigold action on the
 * dark green page or on black. A section with the class pk-dark gets these values (themeCss). surfaceRaised is the
 * black of the header and the footer.
 */
export const darkSectionTheme: Theme = {
  surface: "#07170F",
  surfaceRaised: "#000000",
  foreground: "#F5EFE3",
  foregroundMuted: "#9DB3A6",
  primaryAction: "#E3A93B",
  onPrimaryAction: "#07170F",
  link: "#F5EFE3",
  accent: "#E3A93B",
  border: "#9AA89D",
  focus: "#E3A93B",
  danger: "#FFB3A7",
  dangerSurface: "#3A1A14",
  warning: "#E3A93B",
  warningSurface: "#33280F",
  success: "#A8E0B6",
  successSurface: "#12301F",
  info: "#BFE3D6",
  infoSurface: "#12302A",
  disabledSurface: "#2C4A3C",
  disabledForeground: "#E3DAC5",
  disabledBorder: "#9AA89D",
};

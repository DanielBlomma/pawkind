import type { Theme } from "../colorTokens";
import { defaultTheme } from "./default";

/**
 * The cream section of Daniel's artifact (docs/design/artifact, the campaign list of Discover, B-96): dark green text
 * on cream, white cards and a dark amber accent. A section with the class pk-cream gets these values (themeCss).
 */
export const creamSectionTheme: Theme = {
  ...defaultTheme,
  surface: "#F5EFE3",
  surfaceRaised: "#FFFFFF",
  foreground: "#10241B",
  foregroundMuted: "#43574D",
  primaryAction: "#10241B",
  onPrimaryAction: "#F5EFE3",
  link: "#10241B",
  accent: "#8A5A12",
  border: "#10241B",
};

import type { Theme } from "../colorTokens";
import type { SizeToken } from "../scales";

/**
 * A candidate look for B-51. Daniel picks one, and then it becomes the default theme.
 * fontFamily is for all text, and headingFontFamily only for headings. Each font is self-hosted, with the SIL OFL
 * licence, and has a system font as fallback. The sizes are steps of the scales in scales.ts.
 */
export interface Candidate {
  name: string;
  theme: Theme;
  fontFamily: string;
  headingFontFamily: string;
  h1: SizeToken;
  h2: SizeToken;
  controlRadius: SizeToken;
  cardRadius: SizeToken;
  cardShadow: SizeToken;
}

/** The status colours are the same in each candidate. */
export const statusColors = {
  danger: "#B3261E",
  dangerSurface: "#FCEDEB",
  warning: "#7A4A00",
  warningSurface: "#FFF3D6",
  success: "#1E6B3A",
  successSurface: "#E8F4EA",
} as const;

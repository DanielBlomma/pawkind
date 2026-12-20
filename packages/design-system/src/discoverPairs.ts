import type { ColorToken } from "./colorTokens";
import type { ContrastKind } from "./contrastKinds";
import type { DiscoverColor } from "./themes/discover";

type Colour = ColorToken | DiscoverColor;

export interface DiscoverPair {
  foreground: Colour;
  background: Colour;
  kind: ContrastKind;
  /** The current scene border is decoration in the default theme (2.61:1), and a real border in high contrast. */
  highContrastOnly?: true;
}

const pairs = (foregrounds: Colour[], backgrounds: Colour[], kind: ContrastKind): DiscoverPair[] =>
  foregrounds.flatMap((foreground) => backgrounds.map((background) => ({ foreground, background, kind })));

/**
 * The colour pairs of the dark parts of Discover (B-96) that the shared contrastPairs list does not have. Each
 * pair applies to a dark section in the default theme and to the high-contrast theme.
 */
export const discoverPairs: DiscoverPair[] = [
  ...pairs(["lead", "foreground", "accent"], ["surface"], "text"),
  ...pairs(["outline", "tagBorder"], ["surface"], "ui"),
  ...pairs(["top", "light", "storyText", "dim", "foreground", "accent"], ["surfaceRaised"], "text"),
  ...pairs(["tagBorder"], ["surfaceRaised"], "ui"),
  { foreground: "sceneBorder", background: "surfaceRaised", kind: "ui", highContrastOnly: true },
  ...pairs(["foreground", "storyText", "accent"], ["storySurface"], "text"),
  ...pairs(["ok"], ["storySurface"], "ui"),
  ...pairs(["foreground", "light", "accent"], ["sceneSurface"], "text"),
  // How it works, the cards for shelters and for sponsors (on a dark button, the text is the page surface colour).
  ...pairs(["storyText"], ["surface"], "text"),
  ...pairs(["foreground", "accent", "lead"], ["shelterCard"], "text"),
  ...pairs(["surface"], ["foreground"], "text"),
  ...pairs(["sponsorText", "sponsorLabel", "sponsorMuted"], ["sponsorCard"], "text"),
];

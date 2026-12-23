import type { ColorToken } from "./colorTokens";
import type { ContrastKind } from "./contrastKinds";
import { mapPairs } from "./mapPairs";
import type { DiscoverColor } from "./themes/discover";

type Colour = ColorToken | DiscoverColor;

export interface DiscoverPair {
  foreground: Colour;
  background: Colour;
  kind: ContrastKind;
  /** The current scene border is decoration in the default theme (2.61:1), and a real border in high contrast. */
  highContrastOnly?: true;
  /** The pair is in a cream section (pk-cream), not in a dark section. */
  cream?: true;
}

const pairs = (foregrounds: Colour[], backgrounds: Colour[], kind: ContrastKind): DiscoverPair[] =>
  foregrounds.flatMap((foreground) => backgrounds.map((background) => ({ foreground, background, kind })));

/** The Discover pairs (B-96) that contrastPairs does not have: for a dark (or cream) section and high contrast. */
export const discoverPairs: DiscoverPair[] = [
  ...pairs(["lead", "foreground", "accent"], ["surface"], "text"),
  ...pairs(["outline", "tagBorder"], ["surface"], "ui"),
  ...pairs(["top", "light", "storyText", "dim", "foreground", "accent"], ["surfaceRaised"], "text"),
  ...pairs(["tagBorder"], ["surfaceRaised"], "ui"),
  { foreground: "sceneBorder", background: "surfaceRaised", kind: "ui", highContrastOnly: true },
  ...pairs(["foreground", "storyText", "accent"], ["storySurface"], "text"),
  ...pairs(["ok"], ["storySurface"], "ui"),
  ...pairs(["foreground", "light", "accent"], ["sceneSurface"], "text"),
  // How it works, and the cards for shelters and for sponsors.
  ...pairs(["storyText"], ["surface"], "text"),
  ...pairs(["foreground", "accent", "lead"], ["shelterCard"], "text"),
  ...pairs(["surface"], ["foreground"], "text"),
  ...pairs(["sponsorText", "sponsorLabel", "sponsorMuted"], ["sponsorCard"], "text"),
  // The Demo label border on the photo area of a campaign card.
  { foreground: "foreground", background: "cardPhoto", kind: "ui", cream: true },
  ...mapPairs,
];

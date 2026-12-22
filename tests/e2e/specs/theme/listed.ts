import { contrastPairs, discoverPairs, type ThemeName } from "../../../../packages/design-system/src/index";
import { palettes, tokensOf } from "./themeSteps";

type Kind = "text" | "large-text" | "ui";

// The shared pairs and the pairs of the Discover artifact (B-96).
const listedPairs = [...contrastPairs, ...discoverPairs];
// A text must be in the list as a text pair. A text pair also covers an icon or a border (4.5:1 is more than 3:1).
const listedKinds = { text: ["text"], "large-text": ["text", "large-text"], ui: ["text", "large-text", "ui"] };

/** Whether a colour pair of a kind is in the contrast list of the theme, with the tokens of the first colour set. */
export function listedPair(theme: ThemeName, foreground: string, background: string, kind: Kind) {
  const kinds = listedKinds[kind];
  const sets = palettes(theme).map((palette) => [tokensOf(palette, foreground), tokensOf(palette, background)]);
  const listed = sets.some(([fgTokens, bgTokens]) =>
    listedPairs.some((p) => fgTokens.includes(p.foreground) && bgTokens.includes(p.background) && kinds.includes(p.kind)),
  );
  return { listed, fgTokens: sets[0][0], bgTokens: sets[0][1] };
}

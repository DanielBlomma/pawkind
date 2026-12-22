import { describe, expect, test } from "vitest";

import { contrastRatio } from "../src/contrast";
import { contrastPairs, creamSectionTheme, darkSectionTheme, minimumRatio, themes } from "../src/tokens";

const pairName = (pair: (typeof contrastPairs)[number]) =>
  `${pair.state} ${pair.kind}: ${pair.foreground} on ${pair.background}`;

// The themes of the app and the colours of a dark (pk-dark) and a cream (pk-cream) section in the default theme.
const checked = { ...themes, "dark section": darkSectionTheme, "cream section": creamSectionTheme };

describe.each(Object.entries(checked))("theme %s", (_themeName, theme) => {
  test.each(contrastPairs.map((pair) => [pairName(pair), pair] as const))("%s", (_name, pair) => {
    const ratio = contrastRatio(theme[pair.foreground], theme[pair.background]);
    expect(ratio).toBeGreaterThanOrEqual(minimumRatio[pair.kind]);
  });

  test("has the same tokens as the default theme", () => {
    expect(Object.keys(theme).sort()).toEqual(Object.keys(themes.default).sort());
  });
});

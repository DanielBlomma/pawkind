import { describe, expect, test } from "vitest";

import { contrastRatio } from "../src/contrast";
import { creamSectionTheme, darkSectionTheme, discoverColors, discoverHighContrast, discoverPairs, minimumRatio, themes } from "../src/tokens";

// The Discover colours in a dark and a cream section of the default theme, and in the high-contrast theme (B-96).
const palettes = {
  "dark section": { ...darkSectionTheme, ...discoverColors },
  "cream section": { ...creamSectionTheme, ...discoverColors },
  "high-contrast": { ...themes["high-contrast"], ...discoverHighContrast },
};

describe.each(Object.entries(palettes))("Discover colours in %s", (name, palette) => {
  const section = (pair: (typeof discoverPairs)[number]) => (pair.cream ? "cream section" : "dark section");
  const checked = discoverPairs.filter((pair) => name === "high-contrast" || (section(pair) === name && !pair.highContrastOnly));
  test.each(checked.map((pair) => [`${pair.kind}: ${pair.foreground} on ${pair.background}`, pair] as const))(
    "%s",
    (_pair, { foreground, background, kind }) => {
      expect(contrastRatio(palette[foreground], palette[background])).toBeGreaterThanOrEqual(minimumRatio[kind]);
    },
  );
});

test("each Discover colour has a high-contrast value", () => {
  expect(Object.keys(discoverHighContrast).sort()).toEqual(Object.keys(discoverColors).sort());
});

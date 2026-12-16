import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";

import { contrastRatio } from "../src/contrast";
import { contrastPairs, minimumRatio, sizes, themeCss, themeNames, themes } from "../src/tokens";

const pairName = (pair: (typeof contrastPairs)[number]) =>
  `${pair.state} ${pair.kind}: ${pair.foreground} on ${pair.background}`;

describe.each(themeNames)("theme %s", (themeName) => {
  const theme = themes[themeName];

  test.each(contrastPairs.map((pair) => [pairName(pair), pair] as const))("%s", (_name, pair) => {
    const ratio = contrastRatio(theme[pair.foreground], theme[pair.background]);
    expect(ratio).toBeGreaterThanOrEqual(minimumRatio[pair.kind]);
  });

  test("has the same tokens as the default theme", () => {
    expect(Object.keys(theme).sort()).toEqual(Object.keys(themes.default).sort());
  });
});

test("the pairs check the default, focus, error and disabled states", () => {
  const states = new Set(contrastPairs.map((pair) => pair.state));
  expect([...states].sort()).toEqual(["default", "disabled", "error", "focus"]);
});

test("the focus outline has 3:1 or more on each background in the pairs", () => {
  const backgrounds = new Set(contrastPairs.map((pair) => pair.background));
  backgrounds.delete("primaryAction"); // The outline offset puts the ring outside the button.
  backgrounds.delete("disabledSurface"); // A disabled control cannot get the focus.
  const focusBackgrounds = new Set(
    contrastPairs.filter((pair) => pair.foreground === "focus").map((pair) => pair.background),
  );
  expect([...focusBackgrounds].sort()).toEqual([...backgrounds].sort());
});

test("styles.css uses only the custom properties that themeCss() defines", () => {
  const css = readFileSync(join(import.meta.dirname, "../src/styles.css"), "utf8");
  const defined = new Set(themeCss().match(/--pk-[a-z0-9-]+(?=:)/g));
  const used = new Set(css.match(/--pk-[a-z0-9-]+/g));
  expect(used.size).toBeGreaterThan(0);
  expect([...used].filter((name) => !defined.has(name))).toEqual([]);
});

test("the high-contrast theme overrides each colour token", () => {
  const block = themeCss().split('[data-theme="high-contrast"]')[1];
  for (const value of Object.values(themes["high-contrast"])) {
    expect(block).toContain(value);
  }
});

test("the primary controls have a minimum size of 44 CSS px, also with a small default font size", () => {
  expect(sizes.minTarget).toMatch(/^max\(44px, /);
  const css = readFileSync(join(import.meta.dirname, "../src/styles.css"), "utf8");
  for (const selector of [".pk-button {", ".pk-input,\n.pk-select {", ".pk-choice {"]) {
    const rule = css.slice(css.indexOf(selector), css.indexOf("}", css.indexOf(selector)));
    expect(rule, selector).toContain("min-height: var(--pk-min-target);");
  }
});

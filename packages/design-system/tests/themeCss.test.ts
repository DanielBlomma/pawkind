import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

import { sizes, themeCss, themes } from "../src/tokens";

const css = readFileSync(join(import.meta.dirname, "../src/styles.css"), "utf8");

test("styles.css uses only the custom properties that themeCss() defines", () => {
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
  for (const selector of [".pk-button {", ".pk-input,\n.pk-select {", ".pk-choice {"]) {
    const rule = css.slice(css.indexOf(selector), css.indexOf("}", css.indexOf(selector)));
    expect(rule, selector).toContain("min-height: var(--pk-min-target);");
  }
});

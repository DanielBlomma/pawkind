import { expect, test } from "vitest";

import { fitText } from "../../lib/shareImage/fitText";

// Each character is as wide as half the font size. The area has 20 characters in a line at size 10, and 2 lines.
const measure = (text: string, size: number) => (text.length * size) / 2;
const area = { width: 100, height: 25 };
const fit = (text: string, sizes = [20, 10]) => fitText(text, area, sizes, measure);

test("a text that is too long ends with … after a full word and has no more lines than the area", () => {
  const { lines } = fit("one two three four five six seven eight nine ten eleven twelve");
  expect(lines).toEqual(["one two three four", "five six seven…"]);
});

test("the … never breaks a word that fits on a line only without it", () => {
  const word = "b".repeat(20);
  expect(fit(`aaa ${word} ccc ddd eee fff ggg hhh`).lines).toEqual(["aaa…"]);
});

test("a word that needs more lines than the area ends with …, and an emoji stays whole", () => {
  const { lines } = fit("👩‍👩‍👧".repeat(30));
  expect(lines).toHaveLength(2);
  expect(lines.join("")).toMatch(/^(👩‍👩‍👧)+…$/u);
});

test("a word of 1,000 characters ends with … in the last line of the area", () => {
  expect(fit("x".repeat(1000)).lines).toEqual(["x".repeat(20), `${"x".repeat(19)}…`]);
});

test("one character that is wider than a line gives …, and the words before it stay", () => {
  const wide = Array(101).fill("👩").join("\u200d");
  expect(fit(wide)).toEqual({ size: 10, lines: ["…"] });
  expect(fit(`Help ${wide}`)).toEqual({ size: 10, lines: ["Help…"] });
});

test("a first word that leaves no place for … stays whole", () => {
  expect(fit(`${"W".repeat(40)} help the shelter`).lines).toEqual(["W".repeat(20), "W".repeat(20)]);
  expect(fit(`${"W".repeat(20)} ${"b".repeat(20)} help`).lines).toEqual(["W".repeat(20)]);
});

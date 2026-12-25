import { expect, test } from "vitest";

import { fitText } from "../../lib/shareImage/fitText";

// Each character is as wide as half the font size. The area has 20 characters in a line at size 10, and 2 lines.
const measure = (text: string, size: number) => (text.length * size) / 2;
const area = { width: 100, height: 25 };
const fit = (text: string, sizes = [20, 10]) => fitText(text, area, sizes, measure);

test("a short text has the largest size, and a longer text a smaller size with full words", () => {
  expect(fit("Help Milo")).toEqual({ size: 20, lines: ["Help Milo"] });
  expect(fit("Vaccines and food for Milo")).toEqual({ size: 10, lines: ["Vaccines and food", "for Milo"] });
});

test("a text that is too long ends with … after a full word and has no more lines than the area", () => {
  const { lines } = fit("one two three four five six seven eight nine ten eleven twelve");
  expect(lines).toEqual(["one two three four", "five six seven…"]);
});

test("the … never breaks a word that fits on a line only without it", () => {
  const word = "b".repeat(20);
  expect(fit(`aaa ${word} ccc ddd eee fff ggg hhh`).lines).toEqual(["aaa…"]);
});

test("a word that is wider than a line breaks over lines and loses no letter", () => {
  const word = "x".repeat(30);
  expect(fit(word).lines).toEqual(["x".repeat(20), "x".repeat(10)]);
});

test("a word that needs more lines than the area ends with …, and an emoji stays whole", () => {
  const { lines } = fit("👩‍👩‍👧".repeat(30));
  expect(lines).toHaveLength(2);
  expect(lines.join("")).toMatch(/^(👩‍👩‍👧)+…$/u);
});

test("a no-break space does not divide an amount, and other white space is one space", () => {
  expect(fit("aaaa bbbb cccc RM\u00a0450").lines).toEqual(["aaaa bbbb cccc", "RM\u00a0450"]);
  expect(fit("  Help \n Milo ").lines).toEqual(["Help Milo"]);
});

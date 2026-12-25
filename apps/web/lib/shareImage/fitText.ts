import { longestStart } from "./longestStart";
import { graphemes, wrap } from "./wrap";

/** The line height of a text, as a part of its font size. */
export const lineHeight = 1.15;

export type Area = { width: number; height: number };
/** The width of a text at a font size. */
export type Measure = (text: string, size: number) => number;
export type FittedText = { size: number; lines: string[] };

/**
 * The text in the largest of the sizes (largest first) that fits in the area with full words. A text that is too long
 * for the smallest size ends with "…" after a full word. Only a word that is wider than a line breaks over lines.
 */
export function fitText(text: string, area: Area, sizes: readonly number[], measure: Measure): FittedText {
  // A no-break space (in "RM 450") does not divide words.
  const words = text.trim().split(/[^\S\u00a0]+/);
  const fitsLine = (size: number) => (line: string) => measure(line, size) <= area.width;
  const fits = (lines: string[], size: number) => lines.length <= Math.floor(area.height / (size * lineHeight));
  const size = sizes.find((each) => words.every(fitsLine(each)) && fits(wrap(words, fitsLine(each)), each));
  if (size) return { size, lines: wrap(words, fitsLine(size)) };
  const smallest = sizes[sizes.length - 1];
  const inLine = fitsLine(smallest);
  const lines = (shown: string) => wrap(shown.split(" "), inLine);
  const fitsArea = (shown: string) => fits(lines(shown), smallest);
  // A word that fits on a line only without the "…" would break, so the "…" comes after another word.
  const whole = (word: string) => !inLine(word) || inLine(`${word}…`);
  const all = words.join(" ");
  if (fitsArea(all)) return { size: smallest, lines: lines(all) };
  const short = longestStart(words, " ", fitsArea, whole) || longestStart(graphemes(words[0]), "", fitsArea, () => true);
  return { size: smallest, lines: lines(short) };
}

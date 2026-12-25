import { graphemes } from "./wrap";

type Check = (text: string) => boolean;

/** The longest start of the words (or of a word) with "…" that fits. Empty when not one part fits. */
function longestStart(parts: string[], space: string, fits: Check, whole: Check) {
  let longest = "";
  for (let end = 1; end <= parts.length; end += 1) {
    const text = `${parts.slice(0, end).join(space)}…`;
    if (!fits(text)) break;
    if (whole(parts[end - 1])) longest = text;
  }
  return longest;
}

/**
 * The words as one text that fits. A text that is too long ends with "…" after a word that stays whole with it. When
 * the first word leaves no place for "…", only that word is left. A first word that is too long ends with "…" in the
 * word. Only "…" is left when one character is too wide.
 */
export function shorten(words: string[], fits: Check, whole: Check): string {
  const all = words.join(" ");
  if (fits(all)) return all;
  const start = longestStart(words, " ", fits, whole);
  if (start) return start;
  if (fits(words[0])) return words[0];
  return longestStart(graphemes(words[0]), "", fits, () => true) || "…";
}

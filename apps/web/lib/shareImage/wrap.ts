const segments = new Intl.Segmenter();

/** The characters as a reader sees them: a letter with its accent, or an emoji, stays one part. */
export const graphemes = (word: string) => [...segments.segment(word)].map((part) => part.segment);

type Fits = (line: string) => boolean;

/** Fills lines with the parts. A part that does not fit on the line starts a new line. */
function fill(parts: string[], space: string, fits: Fits): string[] {
  const lines: string[] = [];
  for (const part of parts) {
    const longer = `${lines.at(-1)}${space}${part}`;
    if (lines.length > 0 && fits(longer)) lines[lines.length - 1] = longer;
    else lines.push(part);
  }
  return lines;
}

/** The words in lines. Only a word that is wider than a line breaks over lines. */
export function wrap(words: string[], fits: Fits): string[] {
  const parts = words.flatMap((word) => (fits(word) ? [word] : fill(graphemes(word), "", fits)));
  return fill(parts, " ", fits);
}

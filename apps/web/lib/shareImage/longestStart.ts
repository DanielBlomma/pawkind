/** The longest start of the words (or of a word) with "…" that fits. Empty when not one part fits. */
export function longestStart(parts: string[], space: string, fits: (text: string) => boolean, whole: (part: string) => boolean) {
  let longest = "";
  for (let end = 1; end <= parts.length; end += 1) {
    const text = `${parts.slice(0, end).join(space)}…`;
    if (!fits(text)) break;
    if (whole(parts[end - 1])) longest = text;
  }
  return longest;
}

/** The voice reads 140 words each minute, the maximum of the script. */
const wordTime = 60_000 / 140;

/** The time in ms that the voice needs for the text. */
export const voiceTime = (text: string) => text.split(/\s+/).filter(Boolean).length * wordTime;

/** The times when the voice comes to the words, and when it ends their sentence. */
export function cueOf(spoken: string, words: string) {
  const at = spoken.indexOf(words);
  if (at < 0) throw new Error(`the voice does not say "${words}"`);
  return { cue: voiceTime(spoken.slice(0, at)), end: voiceTime(spoken.slice(0, spoken.indexOf(".", at))) };
}

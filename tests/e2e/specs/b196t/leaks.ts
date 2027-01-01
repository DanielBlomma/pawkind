import type { Sent } from "./sent";

/** A word as plain text, as Base64 and as Base64url. */
const forms = (word: string) => [word, Buffer.from(word).toString("base64").replace(/=+$/, ""), Buffer.from(word).toString("base64url")];

/** The requests that have one of the words in one of its forms, as a full word. */
export function leaks(sent: Sent[], words: string[]) {
  const all = words.flatMap(forms).map((word) => word.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`));
  const found = new RegExp(`(?<![a-z0-9])(${all.join("|")})(?![a-z0-9])`);
  return sent.filter(({ text }) => found.test(text)).map(({ name }) => name);
}

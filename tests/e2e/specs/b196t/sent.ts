import type { IncomingMessage } from "node:http";

export interface Sent {
  name: string;
  /** The headers of each part of a form with a file. */
  parts: string[];
  /** The bytes of the file in the form. */
  file?: Buffer;
  /** The URL, the headers and the body without the file: as sent, without the URL encoding, and without Base64. */
  text: string;
}

const noUrlCode = (text: string) =>
  text.replaceAll("+", " ").replace(/(%[0-9a-f]{2})+/gi, (code) => Buffer.from(code.replaceAll("%", ""), "hex").toString("utf8"));

/** Each long run of Base64 letters as text. A run can start before the Base64 text, so this tries the four positions. */
const noBase64 = (text: string) =>
  (text.match(/[\w+/-]{8,}/g) ?? []).flatMap((run) => [0, 1, 2, 3].map((start) => Buffer.from(run.slice(start), "base64").toString("utf8")));

/** One request with its bytes. */
export function read({ method = "", url = "", rawHeaders }: IncomingMessage, bytes: Buffer): Sent {
  const raw = bytes.toString("latin1");
  const file = /Content-Type: image\/jpeg\r\n\r\n([\s\S]*)\r\n--/.exec(raw)?.[1];
  const body = Buffer.from(file ? raw.replace(file, () => "") : raw, "latin1").toString("utf8");
  const text = [url, ...rawHeaders, body].join("\n");
  const plain = [text, noUrlCode(text)];
  return {
    name: `${method} ${url}`,
    parts: body.match(/Content-(Disposition|Type): .*/g) ?? [],
    file: file === undefined ? undefined : Buffer.from(file, "latin1"),
    text: [...plain, ...plain.flatMap(noBase64)].join("\n").toLowerCase(),
  };
}

/** A word as plain text, as Base64 and as Base64url. */
const forms = (word: string) => [word, Buffer.from(word).toString("base64").replace(/=+$/, ""), Buffer.from(word).toString("base64url")];

/** The requests that have one of the words in one of its forms, as a full word. */
export function leaks(sent: Sent[], words: string[]) {
  const all = words.flatMap(forms).map((word) => word.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`));
  const found = new RegExp(`(?<![a-z0-9])(${all.join("|")})(?![a-z0-9])`);
  return sent.filter(({ text }) => found.test(text)).map(({ name }) => name);
}

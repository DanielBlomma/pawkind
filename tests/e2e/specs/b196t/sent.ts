import type { IncomingMessage } from "node:http";

import { expect } from "@playwright/test";

export interface Sent {
  method: string;
  path: string;
  body: string;
  /** The URL, the headers and the body, also without the URL encoding, in lower case. */
  text: string;
}

/** One request with its bytes. */
export function read({ method = "", url = "", rawHeaders }: IncomingMessage, bytes: Buffer): Sent {
  const body = bytes.toString("utf8");
  const text = [url, rawHeaders.join("\n"), body].join("\n");
  const plain = text.replaceAll("+", " ").replace(/(%[0-9a-f]{2})+/gi, (code) => Buffer.from(code.replaceAll("%", ""), "hex").toString("utf8"));
  return { method, path: url, body, text: `${text}\n${plain}`.toLowerCase() };
}

/** The requests that have one of the words. */
export const leaks = (sent: Sent[], words: string[]) =>
  sent.filter(({ text }) => words.some((word) => text.includes(word.toLowerCase()))).map(({ method, path }) => `${method} ${path}`);

/** The one request with data of the campaign: the small photo copy for the cat or dog suggestion, and nothing else. */
export function expectOnlyPhoto(sent: Sent[]) {
  const posts = sent.filter(({ method }) => method !== "GET");
  expect(posts.map(({ method, path }) => `${method} ${path}`)).toEqual(["POST /api/species/suggestion"]);
  expect(posts[0].body.match(/Content-Disposition: .*/g)).toEqual(['Content-Disposition: form-data; name="file"; filename="photo.jpg"']);
  expect(posts[0].body).toContain("Content-Type: image/jpeg");
  expect(posts[0].body.length).toBeLessThan(100_000);
}

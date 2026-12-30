import { randomUUID } from "node:crypto";

import { answerOf, open } from "./answer";

export const MB = 1024 * 1024;
export const limit = 6 * MB;
type Options = { method?: string; headers?: Record<string, string>; head?: Buffer; tail?: Buffer; stopAt?: number };
const empty = Buffer.alloc(0);

/**
 * Sends a body of this size in chunks, with no Content-Length. It stops when the answer comes, and gives the answer.
 * stopAt: the client breaks the connection there.
 */
export async function sendChunks(path: string, size: number, options: Options = {}) {
  const { method = "POST", headers, head = empty, tail = empty, stopAt = Infinity } = options;
  const sending = open(method, path, headers);
  const total = size - head.length - tail.length;
  let [sent, answered] = [0, false];
  sending.on("response", () => (answered = true));
  sending.write(head);
  const pump = () => {
    while (sent < total && !answered) {
      if (sent >= stopAt) return sending.destroy();
      const part = Buffer.alloc(Math.min(MB / 4, total - sent), " ");
      sent += part.length;
      if (!sending.write(part)) return sending.once("drain", pump);
    }
    if (!answered) sending.end(tail);
  };
  pump();
  return answerOf(sending);
}

/** The start and the end of a multipart body with one file. */
export function fileForm() {
  const boundary = randomUUID();
  const part = `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="cat.jpg"\r\nContent-Type: image/jpeg\r\n\r\n`;
  const headers = { "content-type": `multipart/form-data; boundary=${boundary}` };
  return { headers, head: Buffer.from(part), tail: Buffer.from(`\r\n--${boundary}--\r\n`) };
}

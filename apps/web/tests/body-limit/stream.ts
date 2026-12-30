/** The limit of the web app for one request body: 6 MB. */
export const limit = 6 * 1024 * 1024;
const chunkSize = 64 * 1024;
/** The body can go above the limit with one chunk, and the code must not read more. */
export const mostRead = limit + chunkSize;

/** A stream of this size with no Content-Length. It counts the bytes that the code reads. */
export function countedBody(size: number) {
  const count = { read: 0 };
  const pull = (controller: ReadableStreamDefaultController<Uint8Array>) => {
    const chunk = new Uint8Array(Math.min(chunkSize, size - count.read)).map((_, i) => (count.read + i) % 251);
    if (chunk.length === 0) return controller.close();
    count.read += chunk.length;
    controller.enqueue(chunk);
  };
  return { count, body: new ReadableStream({ pull }, { highWaterMark: 0 }) };
}

/** A request with this body, as Next.js gives it to a route: a stream needs duplex "half". */
export function post(path: string, body: BodyInit, headers: Record<string, string> = {}) {
  const init = { method: "POST", body, headers: { host: "web.test", origin: "http://web.test", ...headers }, duplex: "half" };
  return new Request(`http://web.test${path}`, init);
}

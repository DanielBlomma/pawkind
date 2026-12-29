/** A photo or an evidence file of the API is at most 5 MB (app/photos/clean.py), so a bigger body cannot pass. */
const maxBody = 6 * 1024 * 1024;

export class BodyTooLarge extends Error {}

/**
 * The body of a browser request, or undefined when it has none. A body above maxBody throws BodyTooLarge (B-226): the
 * Content-Length refuses it before the first read, and a body in chunks stops at the chunk that goes above the limit.
 */
export async function limitedBody(request: Request): Promise<ArrayBuffer | undefined> {
  if (Number(request.headers.get("content-length")) > maxBody) throw new BodyTooLarge();
  if (!request.body) return undefined;
  // One buffer that grows. A list of chunks would use much more memory than 6 MB when each chunk is one byte.
  const body = new ArrayBuffer(0, { maxByteLength: maxBody });
  const reader = request.body.getReader();
  for (let next = await reader.read(); !next.done; next = await reader.read()) {
    const start = body.byteLength;
    if (start + next.value.length > maxBody) throw new BodyTooLarge();
    body.resize(start + next.value.length);
    new Uint8Array(body).set(next.value, start);
  }
  return body.slice(0);
}

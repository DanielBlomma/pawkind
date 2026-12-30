import { expect, test } from "@playwright/test";

const MB = 1024 * 1024;
const total = 60 * MB;

/** Sends 60 MB in chunks, with no Content-Length. Gives the answer and the bytes that the client sent. */
async function sendInChunks(baseURL: string, path: string) {
  let sent = 0;
  const pull = (controller: ReadableStreamDefaultController<Uint8Array>) => {
    if (sent === total) return controller.close();
    sent += MB / 4;
    controller.enqueue(new Uint8Array(MB / 4));
  };
  const init = { method: "POST", headers: { origin: baseURL }, body: new ReadableStream({ pull }), duplex: "half" };
  const answer = await fetch(`${baseURL}${path}`, init);
  return { status: answer.status, text: await answer.text(), sent };
}

/** B-226 criterion 1: the client gets the answer while it sends, and the web app answers the next request. */
for (const [path, status, text] of [
  ["/api/species/suggestion", 413, '{"detail":"Too large"}'],
  ["/api/events", 204, ""],
] as const) {
  test(`${path} stops a body in chunks at 6 MB with ${status}`, async ({ baseURL, request }) => {
    const answer = await sendInChunks(baseURL!, path);
    expect([answer.status, answer.text]).toEqual([status, text]);
    // The buffers of the connection hold some MB more than the web app reads.
    expect(answer.sent).toBeGreaterThan(6 * MB);
    expect(answer.sent).toBeLessThan(total / 2);
    expect((await request.get("/en")).status()).toBe(200);
  });
}

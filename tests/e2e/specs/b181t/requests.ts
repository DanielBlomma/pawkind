import { expect, type Page } from "@playwright/test";

/** One request: its method, origin and path, and its texts (path, each query value, and the body). */
type Sent = { line: string; texts: string[] };

/** Records each request of the page. The unit test suggestion-request proves the fields of the photo body. */
export function recordRequests(page: Page) {
  const sent: Sent[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    const texts = [decodeURIComponent(url.pathname), ...url.searchParams.values(), request.postData() ?? ""];
    sent.push({ line: `${request.method()} ${url.origin}${url.pathname}`, texts });
  });
  return sent;
}

/**
 * No demo data leaves the browser (#3112): the only write is the photo suggestion of the app (B-144). No path, no
 * query value and no body has a demo text.
 */
export function expectNoDemoData(sent: Sent[], origin: string, demoTexts: string[]) {
  const writes = sent.filter((item) => !/^(GET|HEAD) /.test(item.line)).map((item) => item.line);
  expect(writes).toEqual(writes.map(() => `POST ${origin}/api/species/suggestion`));
  for (const item of sent) for (const text of demoTexts) expect(item.texts.join(" ")).not.toContain(text);
}

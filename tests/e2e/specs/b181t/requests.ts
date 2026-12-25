import { expect, type Page } from "@playwright/test";

type Sent = { line: string; text: string };
type Record = { sent: Sent[]; forms: string[][] };

/**
 * Each request of the page (method and path, and its address and body as text), and the fields of each FormData that
 * the page sends with fetch: Playwright does not give a multipart body with a Blob.
 */
export async function recordRequests(page: Page): Promise<Record> {
  const record: Record = { sent: [], forms: [] };
  page.on("request", (request) => {
    const line = `${request.method()} ${new URL(request.url()).pathname}`;
    record.sent.push({ line, text: `${decodeURIComponent(request.url())} ${request.postData() ?? ""}` });
  });
  await page.exposeFunction("pkForm", (fields: string[]) => record.forms.push(fields));
  await page.addInitScript(recordForms);
  return record;
}

/** Runs in the page before its scripts: it gives the fields of each FormData of fetch to pkForm. */
function recordForms() {
  const original = window.fetch;
  const field = ([key, value]: [string, FormDataEntryValue]) => `${key}: ${value instanceof Blob ? value.type : value}`;
  window.fetch = (input, init) => {
    const record = (window as unknown as { pkForm: (fields: string[]) => void }).pkForm;
    if (init?.body instanceof FormData) record([...init.body.entries()].map(field));
    return original(input, init);
  };
}

/**
 * No demo data leaves the browser (#3112): the only write is the photo suggestion (B-144), with one field, the JPEG
 * copy of the photo. No address and no body has a demo text.
 */
export function expectNoDemoData({ sent, forms }: Record, demoTexts: string[]) {
  const writes = sent.filter((item) => !/^(GET|HEAD) /.test(item.line)).map((item) => item.line);
  expect(writes).toEqual(writes.map(() => "POST /api/species/suggestion"));
  expect(forms).toEqual(writes.map(() => ["file: image/jpeg"]));
  for (const item of sent) for (const text of demoTexts) expect(item.text).not.toContain(text);
}

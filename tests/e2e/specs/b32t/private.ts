import { randomBytes, randomUUID } from "node:crypto";

import { expect, type Page } from "@playwright/test";

/** A secret-like value (an API key form) and private free texts, all new for each test (no literal key, #2681). */
export function privateData() {
  const id = randomUUID();
  return {
    secret: ["sk", "proj", randomBytes(24).toString("hex")].join("-"),
    care: `Private care need ${id}`,
    file: `private-${id}.pdf`,
    note: `Private note ${id}`,
    story: `Private story ${id}`,
    reason: `Private reason ${id}`,
  };
}

/** No value is in the text. */
export function noneIn(text: string, values: string[]) {
  for (const value of values) expect(text, value).not.toContain(value);
}

/** The text and the HTML of the page have none of the values. */
export async function pageHasNone(page: Page, values: string[]) {
  noneIn(await page.getByRole("main").innerText(), values);
  noneIn(await page.content(), values);
}

/** Each entry of the API has only the fixed fields; an approver has only a role and an id. */
export function onlyFixedFields(entries: Record<string, unknown>[]) {
  for (const entry of entries) {
    expect(Object.keys(entry).sort()).toEqual(["approved_by", "at", "model_version", "status", "type"]);
    if (entry.approved_by) expect(Object.keys(entry.approved_by).sort()).toEqual(["id", "role"]);
  }
  return entries.flatMap((entry) => (entry.approved_by ? [(entry.approved_by as { id: string }).id] : []));
}

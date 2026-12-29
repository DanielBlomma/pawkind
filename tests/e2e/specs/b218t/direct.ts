import { expect, type Page } from "@playwright/test";

import { call, campaignPath, cookieOf } from "../b22t/api";
import type { File } from "../b156/steps";
import { apiURL } from "../b156t/web";

const evidence = { name: "vet-estimate.pdf", type: "application/pdf" };
const facts = { animal_name: "Milo", species: "cat", age: "2 years", care_need: "an eye operation", target: 1200, evidence };

/** The path of a new draft of the shelter in the API. */
export async function newDraft(page: Page, shelter: string) {
  const made = await call(await cookieOf(page.context()), campaignPath(shelter), { locale: "en", facts });
  expect(made.status).toBe(201);
  return campaignPath(shelter, made.body.id);
}

/** Sends the file straight to the API, not through the web app. Gives the status and the JSON of the answer. */
export async function sendDirect(page: Page, method: string, path: string, file: File) {
  const body = new FormData();
  body.append("file", new Blob([new Uint8Array(file.buffer)], { type: file.mimeType }), file.name);
  const answer = await fetch(`${apiURL}${path}`, { method, headers: { Cookie: await cookieOf(page.context()) }, body });
  const text = await answer.text();
  return { status: answer.status, body: text ? JSON.parse(text) : null };
}

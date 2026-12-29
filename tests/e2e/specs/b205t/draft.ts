import { expect, type Page } from "@playwright/test";

import { call, campaignPath, cookieOf } from "../b22t/api";
import type { Member } from "./members";
import type { Photo } from "./photo";

const evidence = { name: "receipt.jpg", type: "image/jpeg" };
const facts = { animal_name: "Milo", species: "cat", age: "2 years", care_need: "an eye operation", target: 1200, evidence };

/** Runs in the page: sends the file as the form does. Gives the status and the times of the request and the answer. */
async function sendFile([url, method, base64]: readonly [string, string, string]) {
  const body = new FormData();
  body.append("file", await (await fetch(`data:image/jpeg;base64,${base64}`)).blob(), "photo.jpg");
  const start = Date.now();
  const { status } = await fetch(url, { method, body });
  return { status, start, end: Date.now() };
}

export const put = (page: Page, url: string, method: string, photo: Photo) =>
  page.evaluate(sendFile, [url, method, photo.buffer.toString("base64")] as const);

/** A new draft in the API. Gives its path in the web app. */
export async function newDraft({ page, id }: Member) {
  const made = await call(await cookieOf(page.context()), campaignPath(id), { locale: "en", facts });
  expect(made.status).toBe(201);
  return `/api${campaignPath(id, made.body.id)}`;
}

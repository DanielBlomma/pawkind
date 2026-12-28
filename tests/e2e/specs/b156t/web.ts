import type { BrowserContext, Page } from "@playwright/test";

import { sql } from "../b28/db";
import { cookieOf, shelterOf } from "../b22t/api";
import { baseURL } from "../../webServers";
import type { File } from "../b156/steps";

export const apiURL = `http://127.0.0.1:${Number(process.env.E2E_PORT_BASE ?? 11000) + 1}`;
export { baseURL };

/** A read with this session cookie ("" for none): the status, the bytes and the headers. */
export async function read(address: string, Cookie: string) {
  const answer = await fetch(address, { headers: Cookie ? { Cookie } : {} });
  return { status: answer.status, bytes: Buffer.from(await answer.arrayBuffer()), headers: answer.headers };
}

/** An upload to this address (web app or API) with this session. Gives the status and the detail of the answer. */
export async function upload(address: string, Cookie: string, file: File) {
  const body = new FormData();
  body.append("file", new Blob([new Uint8Array(file.buffer)], { type: file.mimeType }), file.name);
  const headers = { Origin: baseURL, ...(Cookie ? { Cookie } : {}) };
  const answer = await fetch(address, { method: "PUT", headers, body });
  const text = await answer.text();
  return [answer.status, text && (JSON.parse(text) as { detail: string }).detail];
}

/** The session of the member on the page, and the path of the evidence of the campaign. */
export async function evidencePath(page: Page | { context(): BrowserContext }, id: string) {
  const cookie = await cookieOf(page.context());
  return { cookie, path: `/shelters/${await shelterOf(cookie)}/campaigns/${id}/evidence` };
}

/** The storage key of the evidence file of the campaign, or null. */
export const storageKey = (id: string) =>
  sql("SELECT e.storage_key FROM evidence e JOIN campaigns c ON c.id = e.campaign_id WHERE c.slug = :id", { id })[0][0] as string | null;

import { expect } from "@playwright/test";

import { campaignPath } from "../b22t/api";

const apiURL = `http://127.0.0.1:${Number(process.env.E2E_PORT_BASE ?? 11000) + 1}`;

/** A write call to the API with the session cookie: JSON, or a photo file. Gives the status. */
export async function write(cookie: string, method: "POST" | "PUT", path: string, body: unknown) {
  const headers: Record<string, string> = { Cookie: cookie };
  const payload: BodyInit = body instanceof FormData ? body : JSON.stringify(body);
  if (!(body instanceof FormData)) headers["Content-Type"] = "application/json";
  const response = await fetch(`${apiURL}${path}`, { method, headers, body: payload });
  return response.status;
}

/** A small photo file for the upload API. */
export function photoForm(png: Buffer) {
  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(png)], { type: "image/png" }), "kiki.png");
  return form;
}

/** Each B-66 write of the campaign with this cookie gives one of the statuses: no place, no text, no photo, no send. */
export async function refusesEachWrite(cookie: string, shelter: string, id: string, png: Buffer, statuses: number[]) {
  const calls = [
    await write(cookie, "PUT", `/shelters/${shelter}/place`, { place: "perak" }),
    await write(cookie, "POST", campaignPath(shelter, id, "/revisions"), { parts: { title: "x", story: "y", need: "z" } }),
    await write(cookie, "POST", campaignPath(shelter, id, "/photos"), photoForm(png)),
    await write(cookie, "POST", campaignPath(shelter, id, "/publish"), { revision: 1 }),
  ];
  for (const status of calls) expect(statuses).toContain(status);
}

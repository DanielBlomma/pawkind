import { randomUUID } from "node:crypto";

import { expect, request as requests } from "@playwright/test";

import { test } from "../../consoleErrors";
import { newAddress } from "../../b115t/db/count";
import { visits } from "../../b72/db/visits";
import { countOf, fillCount, full } from "./count";

/** One click of a new tab through the web route /api/events, from this browser address. Gives the status and tab. */
async function click(baseURL: string, address: string) {
  const context = await requests.newContext({ baseURL, extraHTTPHeaders: { "x-forwarded-for": address } });
  const session = randomUUID();
  const status = (await context.post("/api/events", { data: { kind: "click", campaignId: "milo-vaccines", session } })).status();
  await context.dispose();
  return { status, session };
}

// B-116: the web route sends the browser address, so the "event" limit is per browser; a 429 is still 204.
test("B-116 a full address gets 204 and stores nothing; another address stores its event", async ({ baseURL }) => {
  const [first, second] = [newAddress(), newAddress()];
  expect(fillCount(first)).toBe(full);

  const refused = await click(baseURL ?? "", first);
  const stored = await click(baseURL ?? "", second);

  expect([refused.status, stored.status]).toEqual([204, 204]);
  await expect.poll(() => visits(stored.session).rows.map((row) => row.slice(0, 2))).toEqual([["click", "milo-vaccines"]]);
  expect(visits(refused.session).rows).toEqual([]);
  expect([countOf(first), countOf(second)]).toEqual([full, 1]);
});

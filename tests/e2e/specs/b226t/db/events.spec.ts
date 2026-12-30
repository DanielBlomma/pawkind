import { randomUUID } from "node:crypto";

import { expect, test } from "@playwright/test";

import { sql } from "../../b28/db";
import { slugs } from "../../b72/db/bot";
import { limit, sendChunks } from "../send";

const saved = (session: string) => Number(sql("SELECT count(*) FROM visit_events WHERE session_id = CAST(:session AS uuid)", { session })[0][0]);

// B-226 criterion 1: a correct event with spaces up to the size, so that only the size can refuse it.
test("an event above 6 MB is lost with 204, and a usual click after it is saved", async ({ request }) => {
  const [large, click] = [randomUUID(), randomUUID()];
  const [campaignId] = await slugs(request);
  const send = (session: string, size: number) => {
    const head = Buffer.from(JSON.stringify({ kind: "click", campaignId, session }));
    return sendChunks("/api/events", size, { headers: { "content-type": "application/json" }, head });
  };
  try {
    expect((await send(large, limit + 1)).status).toBe(204);
    expect((await send(click, 200)).status).toBe(204);
    await expect.poll(() => saved(click)).toBe(1);
    expect(saved(large)).toBe(0);
  } finally {
    for (const session of [large, click]) sql("DELETE FROM visit_events WHERE session_id = CAST(:session AS uuid)", { session });
  }
});

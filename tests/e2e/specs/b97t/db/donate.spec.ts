import { randomUUID } from "node:crypto";

import { expect } from "@playwright/test";

import { sql } from "../../b28/db";
import { api } from "../../b26/db/campaigns";
import { raised } from "../../b72/db/api";
import { flagsOf } from "./flags";
import { CURL, fastScript } from "./script";
import { test } from "./sessions";

/** A flag never blocks. The flag after the donation is not a part of this test (the slow request limit of notebook 05). */
test("a flagged fast script can make a simulated donation", async ({ playwright, request, sessions, moderator }) => {
  const { session } = await fastScript(CURL, sessions);
  expect(await flagsOf(request, moderator, [session])).toHaveLength(1);
  const before = await raised(request, "milo-vaccines");
  const key = randomUUID();
  const headers = { "X-Visit-Session": session, "Idempotency-Key": key };
  const script = await playwright.request.newContext({ userAgent: CURL, extraHTTPHeaders: headers });
  try {
    const answer = await script.post(`${api}/donations`, { data: { campaign_id: "milo-vaccines", amount: 20 } });
    expect(answer.status()).toBe(201);
    expect(await raised(request, "milo-vaccines")).toBe(before + 20);
  } finally {
    await script.dispose();
    sql("DELETE FROM donation_simulations WHERE idempotency_key = CAST(:key AS uuid)", { key });
  }
});

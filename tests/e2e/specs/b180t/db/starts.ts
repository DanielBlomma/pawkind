import { createHash } from "node:crypto";

import { expect } from "@playwright/test";

import { sql } from "../../b28/db";

/** The number of requests of the member to an endpoint with a rate limit: the API counts each request. */
function hits(limit: string, email: string) {
  const bucket = createHash("sha256").update(`${limit}_member\n${email}`).digest("hex");
  return Number(sql("SELECT coalesce(sum(hits), 0) FROM rate_limit_counts WHERE bucket = :bucket", { bucket })[0][0]);
}

/** The one request for an AI draft, the reads of it, and each workflow job of the shelter with its tries and its last change. */
export function aiWork(email: string) {
  const jobs = sql(
    `SELECT w.kind, w.state, w.attempts, jsonb_array_length(w.history) FROM workflow_runs w
     JOIN members m ON m.shelter_id = w.shelter_id WHERE m.email = :email ORDER BY 1, 4`,
    { email },
  );
  const starts = hits("draft_start", email);
  expect([starts, jobs]).toEqual([1, [["campaign_draft", "succeeded", 1, expect.any(Number)]]]);
  return { reads: hits("draft_read", email), jobs };
}

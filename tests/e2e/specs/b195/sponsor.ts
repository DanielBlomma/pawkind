import { randomUUID } from "node:crypto";

import { sql } from "../b28/db";
import { test as base } from "../b194/member";

/** key: the idempotency key of the test. Its sponsorship record is deleted at the end, also after a failure. */
export const test = base.extend<{ key: string }>({
  key: async ({}, use) => {
    const key = randomUUID();
    try {
      await use(key);
    } finally {
      sql("DELETE FROM sponsor_preferences WHERE idempotency_key = CAST(:key AS uuid)", { key });
    }
  },
});

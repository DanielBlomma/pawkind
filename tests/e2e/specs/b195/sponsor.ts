import { sql } from "../b28/db";
import { test as base } from "../b194/member";

/**
 * amount: an amount that only this test uses, from RM 100.02 to RM 49,999.98, in an even number of sen.
 * After the test, also after a failure, its sponsorship records are deleted.
 */
export const test = base.extend<{ amount: number }>({
  amount: async ({}, use) => {
    const amount = (10_002 + 2 * Math.floor(Math.random() * 1_994_998)) / 100;
    try {
      await use(amount);
    } finally {
      sql("DELETE FROM sponsor_preferences WHERE amount = CAST(:amount AS numeric)", { amount: String(amount) });
    }
  },
});

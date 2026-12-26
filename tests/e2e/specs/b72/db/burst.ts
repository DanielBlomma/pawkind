import { expect } from "@playwright/test";

import { bot, script } from "./bot";
import { clearEvents } from "./db";
import { visits } from "./visits";

/** One burst of 12 clicks at full speed, all stored. Gives the session id. The API drops an event when its slots are busy (record.py). */
export async function burst(baseURL: string) {
  for (let attempt = 0; attempt < 3; attempt++) {
    clearEvents();
    const context = await script(baseURL);
    const session = await bot(context, 12, 0);
    await context.dispose();
    let n = -1;
    await expect.poll(() => n === (n = visits(session).rows.length), { intervals: [1000] }).toBe(true);
    if (n === 12) return session;
  }
  throw new Error("No burst with 12 stored clicks in 3 attempts");
}

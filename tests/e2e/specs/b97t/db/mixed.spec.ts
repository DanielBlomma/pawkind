import { randomUUID } from "node:crypto";

import { expect } from "@playwright/test";

import { locales } from "../../b19/login";
import { snap } from "../../b26/db/tester/shots";
import { logInModerator } from "../../b26/moderator";
import { bot, label, script } from "../../b72/db/bot";
import { flagsOf } from "./flags";
import { heading, headingsOf } from "./queuePage";
import { CURL, fastScript } from "./script";
import { botAndDonor, test } from "./sessions";
import { storedEvents } from "./stored";

/** A script with one click each second starts first and ends last. So an order by the last event is a different order. */
test("a fast script, a slower script and a donor: only the scripts, the oldest first", async ({ page, request, baseURL, sessions, moderator }) => {
  const { bot: oldest, donor } = botAndDonor(sessions);
  const slower = randomUUID();
  sessions.push(slower);
  const context = await script(baseURL ?? "");
  const clicks = bot(context, 12, 1000, slower);
  await storedEvents(slower, 2);
  const { session: fast, rows } = await fastScript(CURL, sessions);
  await clicks;
  await context.dispose();
  const slow = await storedEvents(slower, 12);
  expect(slow).toHaveLength(12);
  expect([slow[0].at < rows[0].at, rows[29].at < slow[11].at]).toEqual([true, true]);

  const all = [donor, fast, slower, oldest];
  const order = [oldest, slower, fast];
  expect((await flagsOf(request, moderator, all)).map((item) => item.session)).toEqual(order.map(label));
  await logInModerator(page, "en", moderator);
  for (const locale of locales) {
    expect(await headingsOf(page, locale, all)).toEqual(order.map((session) => heading(locale, session)));
    await snap(page, locale === "en" ? "mixed" : "mixed-ms");
  }
});

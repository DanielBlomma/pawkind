import { expect } from "@playwright/test";

import { locales } from "../../b19/login";
import { logInModerator } from "../../b26/moderator";
import { flagsOf } from "./flags";
import { heading, headingsOf, itemOf } from "./queuePage";
import { CURL, fastScript } from "./script";
import { test } from "./sessions";
import { expectShown } from "./shown";
import { span } from "./stored";

const reason = {
  en: "Flagged because of: a user agent signal; many events per minute (60 or more).",
  ms: "Ditanda kerana: isyarat ejen pengguna; banyak peristiwa setiap minit (60 atau lebih).",
};

/** B-97 criterion 1. The rate in the reason is true: the stored events give 60 or more in a minute. */
test("k1: 30 events of curl in less than 1 second are in the queue with a true reason", async ({ page, request, sessions, moderator }) => {
  const { session, rows, times } = await fastScript(CURL, sessions, 1);
  test.info().annotations.push({ type: "times", description: times });
  expect(new Set(rows.map((row) => `${row.kind} ${row.agent}`))).toEqual(new Set(["click automation"]));
  expect(new Set(rows.map((row) => row.campaign)).size).toBe(4);
  expect((60 * (rows.length - 1)) / span(rows)).toBeGreaterThanOrEqual(60);

  const items = await flagsOf(request, moderator, [session]);
  expect(items.map(({ events, reason }) => ({ events, reason }))).toEqual([{ events: 30, reason }]);
  const [first, last] = [items[0].first_at, items[0].last_at].map((time) => Date.parse(time));
  expect([first, last]).toEqual([rows[0].at, rows[29].at].map((at) => Math.floor(at * 1000)));

  await logInModerator(page, "en", moderator);
  for (const locale of locales) {
    expect(await headingsOf(page, locale, [session])).toEqual([heading(locale, session)]);
    const item = itemOf(page, locale, session);
    await expect(item.locator("dd")).toHaveText([/\d{2}:\d{2}/, /\d{2}:\d{2}/, "30", reason[locale]]);
    await expectShown(page, item.locator("h3, dd"), locale === "en" ? "k1" : "k1-ms");
  }
});

import { randomUUID } from "node:crypto";

import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { test } from "../../consoleErrors";
import { sessionOf } from "../../b26/db/tester/records";
import { snap } from "../../b26/db/tester/shots";
import { logInModerator } from "../../b26/moderator";
import { tables } from "../../b53t/db/tables";
import { flaggedOf } from "./api";
import { IP, bot, label } from "./bot";
import { clearEvents, donationRows } from "./db";
import { donateToMilo } from "./donor";
import { visits } from "./visits";

const HEADLESS = "Mozilla/5.0 HeadlessChrome/131.0";
test.use({ userAgent: HEADLESS, extraHTTPHeaders: { "x-forwarded-for": IP } });

/** B-72 criterion 4: a flagged tab donates two times; the flag changes no donation. */
test("k4: a flagged session still donates; no donation changes or disappears", async ({ page, request }) => {
  clearEvents();
  const session = randomUUID();
  await page.addInitScript((id) => sessionStorage.setItem("pawkind-visit", id), session);
  await bot(page.request, 12, 1000, session);
  const headers = await sessionOf(makeMember(null));
  expect(await flaggedOf(request, headers)).toEqual([label(session)]);
  const refs = [await donateToMilo(page, request), await donateToMilo(page, request)];
  await snap(page, "k4");
  const rows = donationRows(refs);
  const all = tables().donation_simulations;
  expect(rows.map((row) => row.includes(",20.00,"))).toEqual([true, true]);
  expect(await flaggedOf(request, headers)).toEqual([label(session)]);
  expect([donationRows(refs), tables().donation_simulations]).toEqual([rows, all]);
  const donations = visits(session).rows.filter(([kind]) => kind === "donation");
  const hash = process.env.EVENT_IP_SALT ? expect.stringMatching(/^[0-9a-f]{64}$/) : null;
  expect(donations).toEqual([0, 1].map(() => ["donation", "milo-vaccines", 20, "automation", hash]));
  await logInModerator(page);
  await snap(page, "k4-queue");
});

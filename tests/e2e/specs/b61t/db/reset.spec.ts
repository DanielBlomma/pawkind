import { expect } from "@playwright/test";

import { sql } from "../../b31t/db/sql";
import { test } from "../../consoleErrors";
import { confirm, milo } from "./page";
import { rows } from "./rows";
import { runStep } from "./step";

// B-61 K2: the facilitator does the step of section 5 of the moderator guide after a session. The seed has no
// sponsorship, so the test adds a demo sponsorship to prove that the step keeps it.
const demoSponsorship = "00000000-0000-4000-8000-000000000061";
const none = "Deleted 0 simulated donations and 0 simulated sponsorships.\n";
test.describe.configure({ mode: "serial" });
test.afterAll(() => sql(`DELETE FROM sponsor_preferences WHERE id = '${demoSponsorship}'`));

test("B-61 K2: the step of section 5 deletes the records of a session and keeps the seed", async ({ page }) => {
  runStep();
  expect(runStep()).toBe(none);
  sql(`INSERT INTO sponsor_preferences (id, amount, campaign_ids, is_demo) SELECT '${demoSponsorship}', 100,
    ARRAY[id], true FROM campaigns WHERE slug = 'milo-vaccines' ON CONFLICT (id) DO NOTHING`);
  const before = rows();
  expect(before.donation_simulations.session + before.sponsor_preferences.session).toBe(0);
  expect(before.sponsor_preferences.demo).toEqual([demoSponsorship]);
  await milo(page, 120, "k2-before");

  await confirm(page, "/en/campaigns/milo-vaccines/donate", "?amount=20", /\/donate\/receipt\?ref=/);
  await confirm(page, "/en/sponsors", "?campaigns=milo-vaccines&amount=100", /\/sponsors\/confirmation\?ref=/);
  const session = rows();
  expect(session.donation_simulations).toEqual({ ...before.donation_simulations, session: 1 });
  expect(session.sponsor_preferences).toEqual({ ...before.sponsor_preferences, session: 1 });
  await milo(page, 140, "k2-donated");

  expect(runStep()).toBe("Deleted 1 simulated donations and 1 simulated sponsorships.\n");
  expect(rows()).toEqual(before);
  await milo(page, 120, "k2");
  expect(runStep()).toBe(none);
  expect(rows()).toEqual(before);
});

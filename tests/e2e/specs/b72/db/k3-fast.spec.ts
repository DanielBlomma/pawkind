import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { sessionOf } from "../../b26/db/tester/records";
import { snap } from "../../b26/db/tester/shots";
import { logInModerator } from "../../b26/moderator";
import { flaggedOf } from "./api";
import { bot, script } from "./bot";
import { clearEvents } from "./db";
import { flaggedGroup } from "./queue";
import { visits } from "./visits";

const t = texts.en.Moderation.flagged;

/** B-72 k3: a script at full speed must be flagged. B-97: no flag now. Each other result fails, also a flag. */
test("k3: a scripted bot session at full speed is in the queue with its reason", async ({ page, request, baseURL }) => {
  clearEvents();
  const context = await script(baseURL ?? "");
  const session = await bot(context, 12, 0);
  await context.dispose();
  // The API drops an event when its slots are busy (record.py). Wait until the count is stable.
  let n = -1;
  await expect.poll(() => n === (n = visits(session).rows.length) && n > 0, { intervals: [1000] }).toBe(true);
  const flags = await flaggedOf(request, await sessionOf(makeMember(null)));
  await logInModerator(page);
  await page.goto("/en/moderation");
  const group = flaggedGroup(page, "en");
  await expect(group.getByRole("heading", { level: 2 })).toHaveText(t.title);
  await snap(page, "k3-fast");
  const items = group.locator("li");
  await expect(items.getByRole("heading", { level: 3 })).toHaveText(flags.map((f) => t.session.replace("{session}", f)));
  for (const item of await items.all()) await expect(item.locator("dd").last()).toHaveText(/^Flagged because of: .+\.$/);
  expect(flags, "B-97 is fixed or the queue is wrong: remove the B-97 exception").toEqual([]);
  test.info().annotations.push({ type: "known issue", description: "B-97: a fast script gets no flag (B-88)" });
});

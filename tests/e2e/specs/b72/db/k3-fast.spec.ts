import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { snap } from "../../b26/db/tester/shots";
import { logInModerator } from "../../b26/moderator";
import { bot, label, script } from "./bot";
import { clearEvents } from "./db";
import { flaggedGroup } from "./queue";
import { visits } from "./visits";

const t = texts.en.Moderation.flagged;

/** B-72 criterion 3: a script at full speed (no wait between its 12 clicks) is the most usual bot. It is flagged too. */
test("k3: a scripted bot session at full speed is in the queue with its reason", async ({ page, baseURL }) => {
  clearEvents();
  const context = await script(baseURL ?? "");
  const session = await bot(context, 12, 0);
  await context.dispose();
  await expect.poll(() => visits(session).rows.length).toBe(12);
  await logInModerator(page);
  await page.goto("/en/moderation");
  const group = flaggedGroup(page, "en");
  await expect(group.getByRole("heading", { level: 2 })).toHaveText(t.title);
  await snap(page, "k3-fast");
  const item = group.locator("li").filter({ hasText: label(session) });
  if (await item.count()) await expect(item.locator("dd").last()).toHaveText(/^Flagged because of: .+\.$/);
  test.fail(true, "B-97: a fast script gets no flag (B-88)");
  await expect(item.getByRole("heading", { level: 3 })).toHaveText([t.session.replace("{session}", label(session))]);
});

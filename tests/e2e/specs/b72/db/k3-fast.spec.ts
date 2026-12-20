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
  await snap(page, "k3-fast");
  const item = flaggedGroup(page, "en").locator("li");
  await expect(item.getByRole("heading", { level: 3 })).toHaveText([t.session.replace("{session}", label(session))]);
  await expect(item.locator("dd").last()).toHaveText(/^Flagged because of: .+\.$/);
});

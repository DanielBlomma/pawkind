import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { snap } from "../../b26/db/tester/shots";
import { logInModerator } from "../../b26/moderator";
import { lockEvents } from "./db";
import { flaggedGroup } from "./queue";

const t = texts.en.Moderation;

test("k3: when the API does not answer, the queue page shows the load error", async ({ page }) => {
  await logInModerator(page);
  const { ended } = await lockEvents(9);
  await page.goto("/en/moderation");
  await expect(page.getByRole("main").getByText(t.loadError)).toBeVisible();
  await expect(flaggedGroup(page, "en")).toHaveCount(0);
  await snap(page, "k3-down");
  await ended;
});

import { expect } from "@playwright/test";

import { locales, texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { snap } from "../../b26/db/tester/shots";
import { logInModerator } from "../../b26/moderator";
import { axeInEachTheme } from "../../b62/axe";
import { clearEvents } from "./db";
import { flaggedGroup } from "./queue";

test("k3: with no flagged session, the group says so in en and ms", async ({ page }) => {
  clearEvents();
  await logInModerator(page);
  for (const locale of locales) {
    const m = texts[locale].Moderation.flagged;
    await page.goto(`/${locale}/moderation`);
    await expect(flaggedGroup(page, locale).getByText(m.empty, { exact: true })).toBeVisible();
    await expect(flaggedGroup(page, locale).locator("li")).toHaveCount(0);
    await axeInEachTheme(page);
    await snap(page, locale === "en" ? "k3-empty" : "k3-empty-ms");
  }
});

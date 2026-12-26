import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { locales, texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { sessionOf } from "../../b26/db/tester/records";
import { snap } from "../../b26/db/tester/shots";
import { logInModerator } from "../../b26/moderator";
import { flaggedOf } from "./api";
import { label } from "./bot";
import { burst } from "./burst";
import { flaggedGroup, reasons } from "./queue";

/** B-72 k3, B-97: a script at full speed is flagged. The reason never shows the maximum rate of 60 as an exact number. */
test("k3: a scripted bot session at full speed is in the queue with its reason", async ({ page, request, baseURL }) => {
  const session = label(await burst(baseURL ?? ""));
  expect(await flaggedOf(request, await sessionOf(makeMember(null)))).toEqual([session]);
  await logInModerator(page);
  for (const locale of locales) {
    const t = texts[locale].Moderation.flagged;
    await page.goto(`/${locale}/moderation`);
    const group = flaggedGroup(page, locale);
    await expect(group.getByRole("heading", { level: 2 })).toHaveText(t.title);
    const item = group.locator("li");
    await expect(item).toHaveCount(1);
    await expect(item.getByRole("heading", { level: 3 })).toHaveText(t.session.replace("{session}", session));
    const reason = item.locator("dd").last();
    await expect(reason).toHaveText(reasons[locale]);
    await expect(reason).not.toContainText("(60)");
    await snap(page, locale === "en" ? "k3-fast" : "k3-fast-ms");
  }
});

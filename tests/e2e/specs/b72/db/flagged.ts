import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../../b19/login";
import { snap } from "../../b26/db/tester/shots";
import { expectSeen } from "../../donate/b21t/seen";
import { flaggedGroup, reasons } from "./queue";

/** The queue page shows this session one time, with its reason. */
export async function expectFlagged(page: Page, locale: Loc, session: string) {
  const t = texts[locale].Moderation.flagged;
  await page.goto(`/${locale}/moderation`);
  const group = flaggedGroup(page, locale);
  await expect(group.getByRole("heading", { level: 2 })).toHaveText(t.title);
  const heading = page.getByRole("heading", { level: 3, name: t.session.replace("{session}", session), exact: true });
  const item = group.locator("li").filter({ has: heading });
  await expect(item).toHaveCount(1);
  const reason = item.locator("dd").last();
  await expect(reason).toHaveText(reasons[locale]);
  for (const seen of [heading, reason]) await expectSeen(seen);
  await snap(page, locale === "en" ? "k3-fast" : "k3-fast-ms");
}

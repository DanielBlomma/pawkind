import { expect, type Page } from "@playwright/test";

import { expectSeen } from "../b158t/seen";
import { progressText } from "../campaignText";
import type { Loc } from "../b19/login";
import { raisedOnPage } from "../donate/journey/steps";

/** The raised amount of the row Raised. A user sees it, and sees the same amount in the line at the top of the page. */
export async function seenRaised(page: Page, locale: Loc) {
  const [top, rows] = [page.locator(".campaign-progress-text").first(), page.locator(".campaign-money dd")];
  // expectSeen does not wait for the page to open.
  await expect(top).toBeVisible();
  await expectSeen(top);
  await expectSeen(rows);
  const target = Number((await rows.first().innerText()).replace(/[^\d.]/g, ""));
  const raised = await raisedOnPage(page);
  await expect(top).toHaveText(progressText(locale, raised, target));
  return raised;
}

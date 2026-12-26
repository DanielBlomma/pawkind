import { expect, type Page } from "@playwright/test";

import { expectSeen } from "../b158t/seen";
import { raisedOnPage } from "../donate/journey/steps";

/** The raised amount of the campaign page, when a user sees it at the top of the page and in the row Raised. */
export async function seenRaised(page: Page) {
  const amounts = [page.locator(".campaign-progress-text").first(), page.locator(".campaign-money > div").nth(1).getByRole("definition")];
  for (const amount of amounts) {
    // expectSeen does not wait for the page to open.
    await expect(amount).toBeVisible();
    await expectSeen(amount);
  }
  return raisedOnPage(page);
}

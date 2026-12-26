import { expect, type Page } from "@playwright/test";

import { expectNoSeriousIssueInEachTheme } from "../axeStates/scan";
import { applyTheme } from "../themes";

/** axe in each theme for the page as it is now, and then the first theme again. */
export async function scan(page: Page) {
  await expectNoSeriousIssueInEachTheme(page);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "high-contrast");
  await applyTheme(page, "default");
}

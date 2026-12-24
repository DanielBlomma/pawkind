import { expect, type Page } from "@playwright/test";

/**
 * The error summary has the focus and one link for each error, in this order. The link of the last error moves the
 * focus to its field, and that field has aria-invalid.
 */
export async function expectSummary(page: Page, links: string[]) {
  const summary = page.locator("main .new-campaign-summary");
  await expect(summary).toBeFocused();
  await expect(summary.getByRole("link")).toHaveText(links);
  const last = summary.getByRole("link").last();
  const id = ((await last.getAttribute("href")) ?? "").slice(1);
  await last.click();
  await expect(page.locator(`[id="${id}"]`)).toBeFocused();
  await expect(page.locator(`[id="${id}"]`)).toHaveAttribute("aria-invalid", "true");
}

import { expect, type Page } from "@playwright/test";

/**
 * The error summary has the focus and one link for each error, in this order: [text, id of the field]. Each link goes
 * to #id, and a click moves the focus to that field, which has aria-invalid.
 */
export async function expectSummary(page: Page, links: [string, string][]) {
  const summary = page.locator("main .new-campaign-summary");
  await expect(summary).toBeFocused();
  await expect(summary.getByRole("link")).toHaveText(links.map(([text]) => text));
  for (const [index, [, id]] of links.entries()) {
    const link = summary.getByRole("link").nth(index);
    await expect(link).toHaveAttribute("href", `#${id}`);
    await link.click();
    await expect(page.locator(`[id="${id}"]`)).toBeFocused();
    await expect(page.locator(`[id="${id}"]`)).toHaveAttribute("aria-invalid", "true");
  }
}

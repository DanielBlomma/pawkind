import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { provenancePath } from "../b32/provenance";

/** The item of the campaign in the review queue of the moderator, found by its history link. */
function item(page: Page, slug: string) {
  const link = page.locator(`a[href$="/provenance/${slug}"]`);
  return { link, item: page.getByRole("main").locator("li.moderation-item").filter({ has: link }) };
}

/** Opens the history of the campaign from the queue with the keyboard (focus, then Enter). */
export async function openFromQueue(page: Page, slug: string, locale: Loc) {
  const { link } = item(page, slug);
  await link.focus();
  await expect(link).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(provenancePath(locale, slug));
}

/** Rejects the campaign in the queue with this reason, and waits until the item goes away. */
export async function rejectInQueue(page: Page, slug: string, reason: string, locale: Loc) {
  const t = texts[locale].Moderation;
  const { item: found } = item(page, slug);
  const button = found.getByRole("button", { name: t.reject, exact: true });
  await expect(button).toBeEnabled();
  await found.getByLabel(t.reasonLabel).fill(reason);
  await button.click();
  await expect(found).toHaveCount(0);
}

/** Opens the history of the campaign from its card on the dashboard of the own shelter. */
export async function openFromDashboard(page: Page, slug: string, locale: Loc) {
  await page.goto(`/${locale}/shelters`);
  const card = page.getByRole("main").locator("li.shelter-card").filter({ has: page.locator(`#own-campaign-${slug}`) });
  await card.getByRole("link", { name: texts[locale].Provenance.link }).click();
  await expect(page).toHaveURL(provenancePath(locale, slug));
}

import { expect, type Page } from "@playwright/test";

import { cardAmountText, type Locale, progressText } from "../../campaignText";

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * The Coco card of Discover shows this raised amount of RM 400, with the percent. The card format of B-96
 * ("RM 440 of RM 400" and "110%") and the format before B-96 (the progress text of the campaign page) both count.
 */
export async function expectCocoCard(page: Page, locale: Locale, raised: number) {
  const card = page.locator(".browse-list > li").filter({ hasText: "Coco" });
  const texts = [cardAmountText(locale, raised, 400), progressText(locale, raised, 400)];
  await expect(card).toContainText(new RegExp(texts.map(escape).join("|")));
}
